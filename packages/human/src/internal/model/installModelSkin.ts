import {
  AutoMovieGeometryMeshExtract,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMeshReduction as Reduction,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import { garmentWearerOwners } from "../garment-wearer/garmentWearerOwners";
import { poseGarmentWearer } from "../garment-wearer/poseGarmentWearer";
import { stateGarmentRings } from "../garment-wearer/stateGarmentRings";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { encodeHumanSkin } from "../skin-rig/archive/encodeHumanSkin";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { attachRegisteredSkinTopology } from "../skin-rig/attachRegisteredSkinTopology";
import { bindRegisteredHumanSkin } from "../skin-rig/bindRegisteredHumanSkin";
import { markHumanSkinRows } from "../skin-rig/markHumanSkinRows";
import { registeredBodyMesh } from "../skin-rig/registeredBodyMesh";
import { registeredHumanSkinRig } from "../skin-rig/registeredHumanSkinRig";
import { WEARER_DEVIATION } from "./WEARER_DEVIATION";
import { humanFinding } from "./humanFinding";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

export function installModelSkin(
  registry: IAutoMovieCompilerRegistry,
): IQueries {
  const surface = registry.register<IPreparation, IRegisteredHumanConstruction.IPacked, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.skinSurface",
      keying: "content",
      execute: (_current, key) => prepareHumanSkinSurface(key.input),
    },
  );
  const query = registry.register<IPreparation, IRegisteredArchive, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.skin",
      keying: "content",
      execute: (current, key) => {
        const source = surface(current, key);
        return source.success ? compile(key.input, source.value) : source;
      },
    },
  );
  function restore(
    archive: Uint8Array<ArrayBuffer>,
    input: IPreparation,
  ): IAutoMovieHumanPreparedSkin {
    const prepared: IAutoMovieHumanPreparedSkin = decodeHumanSkin(
      archive,
      input.identity,
      archive.byteLength,
    );
    // The decoder reattaches the package's corrective template. Detach it
    // before the drawing and anatomical mesh share the recipient's copy.
    const correctives: IAutoMovieMeshSkinCorrectives | undefined = prepared.bodyMesh.skin?.correctives;
    if (correctives) correctives.network = structuredClone(correctives.network);
    return attachRegisteredSkinTopology(prepared);
  }
  const bake = registry.register<IAppearanceInput, IBakedAppearance, IAutoMovieModelReader.Finding, "content">({
    name: "human.appearance", keying: "content",
    execute: (context, { input: { preparation, author, size } }) => {
      const result = query(context, { type: "content", input: preparation });
      if (!result.success) return result;
      const prepared = restore(result.value.archive, preparation);
      try {
        const { model, losses, findings } = dressHumanSkin(prepared, { ...author, head: preparation.parameters.head }, size);
        const warnings = findings.map(({ path, reason }) =>
          notice(["human", "parameters"], "an appearance that can be drawn as it is", `${path}: ${reason}`, path));
        const id = context.digest({ bind: preparation.identity, author, size });
        // The registry copies enumerable data. Carry the typed slots beside
        // each view so cloning never invokes the lazy number[] accessors.
        const buffers = model.parts.map(({ geometry }) =>
          geometry.type === "mesh" ? readPreparedMeshBuffers(geometry.mesh) : undefined);
        const parts = model.parts.map((part, index) => {
          const { geometry } = part;
          return geometry.type === "mesh" && buffers[index]
            ? { ...part, geometry: { ...geometry, mesh: { ...viewPreparedMesh(geometry.mesh) } } }
            : part;
        });
        return { success: true, value: { model: { ...model, parts, id }, losses, buffers }, warnings };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        const { model } = prepared;
        return {
          success: true,
          value: {
            model: { ...model, parts: model.parts.map((part) => part.geometry.type === "mesh"
              ? { ...part, geometry: { ...part.geometry, mesh: { ...viewPreparedMesh(part.geometry.mesh) } } }
              : part) },
            losses: [],
            buffers: model.parts.map(({ geometry }) =>
              geometry.type === "mesh" ? readPreparedMeshBuffers(geometry.mesh) : undefined),
          },
          warnings: [notice(["human", "parameters"], "a skin and hair configuration that can be drawn",
            `${error.message}. The person is drawn without any authored appearance.`, error.message)],
        };
      }
    },
  });
  // Only chart readers request material coordinates. Preserve the compact
  // draw-only preparation for every other consumer.
  function withCharts(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IPreparation {
    if (input.construction.detail !== "draw") return input;
    const construction = {
      ...input.construction,
      detail: "coordinates" as const,
    };
    return {
      ...input,
      construction,
      identity: humanSkinIdentity(context, { ...input, construction }),
    };
  }
  const appearance: IQueries["appearance"] = (
    context,
    input,
    author,
    asked = IMAGE_EDGE,
  ) => {
    if (!author.appearance && !author.pigmentation) {
      const neutral = skin(context, input);
      return neutral.success
        ? { success: true, value: { model: neutral.value.model, losses: [] } }
        : neutral;
    }
    input = withCharts(context, input);
    const sized: boolean = Number.isSafeInteger(asked) && asked >= 1;
    const size: number = sized ? asked : IMAGE_EDGE;
    const result = bake(context, {
      type: "content",
      input: { preparation: input, author, size },
    });
    if (!result.success) return result;
    const { model, losses, buffers } = result.value;
    for (const [index, part] of model.parts.entries()) {
      const attributes = buffers[index];
      if (attributes && part.geometry.type === "mesh")
        attachPreparedMeshBuffers(part.geometry.mesh, attributes);
    }
    const warnings = [
      ...sized ? [] : [notice(["size"], "a positive image edge in pixels", `No image has this edge, and ${size} pixels are drawn.`, asked)],
      ...result.warnings ?? [],
    ];
    return {
      success: true,
      value: { model, losses },
      ...warnings.length === 0 ? {} : { warnings },
    };
  };
  function skin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkin> {
    const result: IResult<IRegisteredArchive> = query(context, {
      type: "content",
      input,
    });
    if (!result.success) return result;
    const { archive, joints, meshes, palette } = result.value;
    const prepared = restore(archive, input);
    const { model, eyeMeshes, mouthMeshes, constructionDiagnostics, pieceDiagnostics } = prepared;
    return {
      success: true,
      value: {
        model,
        bodyMesh: registeredBodyMesh(prepared.bodyMesh, palette),
        eyeMeshes,
        mouthMeshes,
        constructionDiagnostics,
        pieceDiagnostics,
        skeleton: input.skeleton,
        bind: input.identity,
        joints,
        meshes,
        coordinates: input.construction.detail === "draw"
          ? null
          : {
              coordinate: prepared.coordinate,
              locate: prepared.locate,
            },
      },
    };
  }
  function encode(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkinArchive> {
    if (humanSkinIdentity(context, input) !== input.identity)
      return {
        success: false, value: null,
        errors: [humanFinding("human.encodeSkin", "reference", ["identity"],
          "the current preparation identity", "The resolved skin inputs have changed.")],
      };
    const result: IResult<IRegisteredArchive> = query(context, {
      type: "content",
      input,
    });
    if (!result.success) return {
      ...result, errors: result.errors.map((error) =>
        error.producer === "human.skin" ? { ...error, producer: "human.encodeSkin" } : error),
    };
    // Top-level tracked calls return a detached copy owned by this request.
    const { identity, archive } = result.value;
    return { success: true, value: { identity, archive } };
  }
  const wearer = registry.register<IPreparation, IRegisteredWearer, IAutoMovieModelReader.Finding, "content">({
    name: "human.skinWearer", keying: "content",
    execute: (current, { input }) => {
      const result = surface(current, { type: "content", input });
      if (!result.success) return result;
      const { mesh, skeleton, bind } = result.value;
      const rig = registeredHumanSkinRig(skeleton, bind, input.identity);
      const joints: IRegisteredWearer["neutral"]["joints"] = Object.fromEntries(
        rig.skeleton.bones.map(({ bone }) => {
          const [x, y, z] = rig.jointPositions.get(bone)!;
          return [bone, { x, y, z }];
        }),
      );
      // A point keeps its place in the bone from the skin to every pose, so
      // the way back from the bone is the bone's own frame in this skin.
      const frames: IRegisteredWearer["neutral"]["frames"] = Object.fromEntries(
        rig.skeleton.bones.map(({ bone }) => [bone, Rigid.inverse(rig.bindings.get(bone)!.inverseBind)]),
      );
      const { leftUpperLeg: left, rightUpperLeg: right } = joints;
      const orientation: IRegisteredWearer["neutral"]["orientation"] = Object.fromEntries(
        (["hips", "spine", "chest", "upperChest"] as const)
          .filter((name) => joints[name])
          .map((name) => [name, Q.identity()]),
      );
      if (!left || !right || left.z >= right.z) return {
        success: false, value: null,
        errors: [humanFinding("human.wearer", "unsupported", ["wearer", "restBones"],
          "native hip landmarks", "Missing or reflected native skin landmarks.")],
      };
      // Retain the same indexed rows and binary32 positions as the drawing.
      // Registered seams share their indices. Neutral tapes need no weights,
      // expression targets, corrective network or encoded skin archive.
      const { remap, used } = markHumanSkinRows(mesh.positions.length / 3, mesh.indices);
      const allowed = garmentWearerOwners(mesh.owners);
      const positions = new Float32Array(3 * used);
      const vertices: number[] = [];
      let next = 0;
      for (let i = 0; i < remap.length; ++i) {
        if (!remap[i]) continue;
        remap[i] = next;
        if (allowed[mesh.coordinates[3 * i]!]) vertices.push(next);
        for (let axis = 0; axis < 3; ++axis)
          positions[3 * next + axis] = mesh.positions[3 * i + axis]!;
        ++next;
      }
      const neutral: IRegisteredWearer["neutral"] = {
        positions, indices: used === remap.length ? mesh.indices : mesh.indices.map((
          index,
        ) => remap[index]!),
        joints, frames, orientation,
      };
      return { success: true, value: { vertices, neutral: {
        ...neutral,
        rings: stateGarmentRings(neutral, () => ({ x: 1, y: 0, z: 0 })),
      } } };
    },
  });
  const posed = registry.register<
    { preparation: IPreparation; stance: readonly IAutoMovieJointPose[] },
    IRegisteredWearer, IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.posedWearer", keying: "content",
    execute: (current, { input: { preparation, stance } }) => {
      const registered = query(current, { type: "content", input: preparation });
      if (!registered.success) return registered;
      const result = poseGarmentWearer(restore(registered.value.archive, preparation), stance);
      if (!result.success) return {
        success: false, value: null,
        errors: result.errors.map((error) =>
          humanFinding("human.posedWearer", "range", ["stance"], error.expected, error.reason)),
      };
      const { accepts, ...neutral } = result.value;
      const vertices: number[] = [];
      for (let i = 0; i < neutral.positions.length / 3; ++i)
        if (!accepts || accepts(i)) vertices.push(i);
      return { success: true, value: { neutral, vertices }, ...(result.warnings?.length && {
        warnings: result.warnings.map(({ expected, reason }) => ({
          ...humanFinding("human.posedWearer", "range", ["stance"], expected, reason), severity: "warning" as const,
        })),
      }) };
    },
  });
  const contact = registry.register<IPreparation, IWearerContact, IAutoMovieModelReader.Finding, "content">(
    {
      name: "human.wearerContact",
      keying: "content",
      execute: (current, { input }) => {
        const registered = query(current, { type: "content", input });
        if (!registered.success) return registered;
        const { positions, indices } = viewPreparedMesh(
          restore(registered.value.archive, input).bodyMesh,
        );
        return {
          success: true,
          value: Reduction.reduce(positions, indices!, WEARER_DEVIATION),
        };
      },
    },
  );
  const wearerSkin: IQueries["wearerSkin"] = (current, input) => {
    const preparation = withCharts(current, input);
    const surface = contact(current, { type: "content", input: preparation });
    if (!surface.success) return surface;
    const neutral = wearer(current, { type: "content", input: preparation });
    if (!neutral.success) return neutral;
    const registered = query(current, { type: "content", input: preparation });
    if (!registered.success) return registered;
    const { bodyMesh, restBones, skeleton } = restore(
      registered.value.archive,
      preparation,
    );
    return {
      success: true,
      value: {
        mesh: viewPreparedMesh(bodyMesh),
        rest: restBones,
        helpers: skeleton.helpers ?? [],
        frames: neutral.value.neutral.frames!,
        ...surface.value,
        deviation: WEARER_DEVIATION,
      },
    };
  };
  // The legs carry the skin of the hips. Below the crotch they part into two
  // outlines, which no torso reading accepts.
  const sections: IQueries["sections"] = (context, input) => {
    const result = surface(context, { type: "content", input });
    if (!result.success) return result;
    const { positions, indices, coordinates, owners } = result.value.mesh;
    return {
      success: true,
      value: AutoMovieGeometryMeshExtract.prepareUpright(
        {
          positions: Array.from(positions),
          indices: Array.from(indices),
          coordinates: Array.from(coordinates),
          owners,
        },
        (owner) => /^(?:trunk(?:\.crotch)?|leg\.(?:left|right))$/u.test(owner),
      ),
    };
  };
  return {
    skin,
    encode,
    appearance,
    sections,
    wearerSkin,
    wearer: (current, input, stance) => {
      const preparation = withCharts(current, input);
      return stance?.length
        ? posed(current, { type: "content", input: { preparation, stance } })
        : wearer(current, { type: "content", input: preparation });
    },
  };
}
type IWearerContact = Pick<IAutoMovieModelProducts.IWearerSkin, "vertices" | "indices">;
type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

type IResult<Value> = IAutoMovieResult<Value, ReturnType<typeof humanFinding>, null>;

// Store the normalized drawing once. The anatomical palette differs only in
// its toe channels. Neither reader closures nor the shared corrective network
// can cross a structured clone and still satisfy the preparation contract.
interface IRegisteredArchive
  extends
    IAutoMovieModelProducts.ISkinArchive,
    Pick<IAutoMovieModelProducts.ISkin, "joints" | "meshes"> {
  readonly palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">;
}

interface IAppearanceInput {
  readonly preparation: IPreparation;
  readonly author: Parameters<typeof dressHumanSkin>[1];
  readonly size: number;
}

/** Something that the model shows otherwise than it was asked. */
function notice(
  segments: readonly (string | number)[], expected: string, reason: string, value: number | string,
): ReturnType<typeof humanFinding> {
  return {
    ...humanFinding("human.appearance", "range", segments, expected, reason, value),
    severity: "warning",
  };
}

interface IBakedAppearance extends IAutoMovieModelProducts.IAppearance {
  readonly buffers: readonly (IPreparedMeshBuffers | undefined)[];
}

interface IRegisteredWearer {
  readonly neutral: IAutoMovieModelProducts["wearer"];
  readonly vertices: readonly number[];
}

interface IQueries {
  sections(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.IBodySections>;
  wearer(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    stance?: readonly IAutoMovieJointPose[],
  ): IResult<IRegisteredWearer>;
  wearerSkin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.IWearerSkin>;
  appearance(
    context: IAutoMovieCompilerQueryContext, input: IPreparation,
    author: Parameters<typeof dressHumanSkin>[1], size?: number,
  ): IResult<IAutoMovieModelProducts.IAppearance>;
  skin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkin>;
  encode(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkinArchive>;
}

/** Edge of the skin's images where none is asked for, pixels. */
const IMAGE_EDGE: number = 4096;

function compile(
  input: IPreparation,
  source: IRegisteredHumanConstruction.IPacked,
): IResult<IRegisteredArchive> {
  const { identity, construction } = input;
  let binding: ReturnType<typeof bindRegisteredHumanSkin>;
  try {
    binding = bindRegisteredHumanSkin(source, identity);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.skin",
          "unsupported",
          ["bind"],
          "a registered binding supporting the requested detail",
          error.message,
        ),
      ],
    };
  }
  const { joints, meshes, bodyMesh } = binding.skin;
  const { joints: names, boneIndices } = bodyMesh.skin!;
  // The synchronous model API has no storage budget. The preparation queue
  // applies the recipient's byte limit before admitting or storing the bytes.
  const archive: Uint8Array<ArrayBuffer> = encodeHumanSkin(
    binding.prepared,
    identity,
    Number.MAX_SAFE_INTEGER,
    {
      includeCoordinates: construction.detail !== "draw",
    },
  );
  return {
    success: true,
    value: {
      identity,
      archive,
      joints,
      meshes,
      palette: { joints: names, boneIndices },
    },
  };
}
