import { AutoMovieGeometryGarment,
  AutoMovieGeometryMeshExtract,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryModel,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryMeshReduction,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshSkin,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import { bindFigureBranches } from "../figure-rig/bindFigureBranches";
import { extendFigureRig } from "../figure-rig/extendFigureRig";
import { figureBranchObstacles } from "../figure-rig/figureBranchObstacles";
import { installShoulderBorder } from "../figure-rig/installShoulderBorder";
import { placeFigureBranches } from "../figure-rig/placeFigureBranches";
import type { shoulderBorder } from "../figure-rig/shoulderBorder";
import { HUMAN_GARMENT_PAIRS } from "../garment-wearer/HUMAN_GARMENT_PAIRS";
import { garmentWearerOwners } from "../garment-wearer/garmentWearerOwners";
import { poseGarmentWearer } from "../garment-wearer/poseGarmentWearer";
import { stateGarmentRings } from "../garment-wearer/stateGarmentRings";
import { checkHumanPartFactorySelections } from "../profile-loft/checkHumanPartFactorySelections";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { encodeHumanSkin } from "../skin-rig/archive/encodeHumanSkin";
import { attachRegisteredSkinTopology } from "../skin-rig/attachRegisteredSkinTopology";
import { bindRegisteredHumanSkin } from "../skin-rig/bindRegisteredHumanSkin";
import { registeredBodyMesh } from "../skin-rig/registeredBodyMesh";
import { registeredHumanSkinRig } from "../skin-rig/registeredHumanSkinRig";
import { registeredHumanWearerLandmarks } from "../skin-rig/registeredHumanWearerLandmarks";
import { restoreHumanSkin } from "../skin-rig/restoreHumanSkin";
import { humanFinding } from "./humanFinding";
import { humanResult } from "./humanResult";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { installHumanAppearance } from "./installHumanAppearance";
import { installHumanArms } from "./installHumanArms";
import { layHumanHeadLayout } from "./layHumanHeadLayout";
import { passHumanFindings } from "./passHumanFindings";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

export function installModelSkin(
  registry: IAutoMovieCompilerRegistry,
  factories?: IAutoMovieHumanPartFactories,
  assemble: IAutoMovieCompilerModelProvider.Assemble = (_context, input) => AutoMovieGeometryModel.assembleModel(input),
  border: ReturnType<typeof installShoulderBorder> = installShoulderBorder(registry),
): IQueries {
  // A surface is a construction request. Neither its parts nor its finished
  // mesh belong to the compiler's persistent content store.
  function surface(current: IAutoMovieCompilerQueryContext, input: IPreparation, purpose: "binding" | "surface" = "binding") {
    const { parameters, skeleton, bind, construction } = input;
    const prepare = (measures: prepareHumanSkinSurface.IMeasures) =>
      prepareHumanSkinSurface(
        measures,
        factories,
        installHumanArms(current),
        {
          readLayout: (layout) => current.service("human.headLayout", (key) => layHumanHeadLayout(key, factories), layout),
          observe: current.observe,
          purpose,
        },
      );
    // The stage's name carries the purpose, which the measures do not.
    return current.service("human.skinSurface",
      (measures: prepareHumanSkinSurface.IMeasures) =>
        current.keep ? current.keep(`surface.${purpose}`, prepare, measures) : prepare(measures),
      { parameters, skeleton, ...(bind && { bind }), construction: { accuracy: construction.accuracy } });
  }
  function bound(
    current: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    measured?: ReturnType<typeof surface>,
  ): IResult<IRegisteredBoundSkin> {
    return current.service("human.boundSkin", (request) => {
      const source = measured ?? surface(current, request);
      return source.success ? compile(request, source.value, border(current), current.observe, current.keep) : source;
    }, input);
  }
  function archive(
    current: IAutoMovieCompilerQueryContext,
    preparation: IPreparation,
  ): IResult<IAutoMovieModelProducts.ISkinArchive> {
    return current.service("human.skinArchive", (input) => {
      const result = readBound(current, input);
      if (!result.success) return result;
      const { identity, data } = result.value;
      const made = assemble(current, data.model);
      // The archive stores each geometry once and refers to it by part order.
      // A preview with omitted parts cannot be decoded against these rows.
      const warnings = [...result.warnings ?? [], ...made.warnings ?? []];
      if (!made.success) return { ...made, value: null, warnings };
      // The synchronous model API has no storage budget. The preparation queue
      // applies the recipient's byte limit before admitting or storing the bytes.
      const bytes: Uint8Array<ArrayBuffer> = encodeHumanSkin(
        restoreHumanSkin({ ...data, model: made.value }),
        identity,
        Number.MAX_SAFE_INTEGER,
        {
          includeCoordinates: input.construction.detail !== "draw",
        },
      );
      return { success: true, value: { identity, archive: bytes }, ...(warnings.length && { warnings }) };
    }, preparation);
  }
  function restore(
    data: IRegisteredBoundSkin["data"],
  ): IAutoMovieHumanPreparedSkin {
    return attachRegisteredSkinTopology(data);
  }
  // Paint and accessories read the same body during one synchronous dressing.
  // Nested factory calls restore the outer binding when they return.
  let dressing: { identity: string; skin: IResult<IAutoMovieHumanPreparedSkin> } | undefined;
  const bake = installHumanAppearance(registry, (_current, input) => {
    if (!dressing || dressing.identity !== input.identity)
      throw new Error("Appearance requested outside its skin construction.");
    return dressing.skin;
  }, factories);
  function readBound(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    result: IResult<IRegisteredBoundSkin> = bound(context, withCharts(context, input)),
  ): IResult<IRegisteredBoundSkin> {
    if (!result.success || input.construction.detail !== "draw") return result;
    const { identity } = input;
    const { data } = result.value;
    const { model, revision } = data;
    return {
      ...result,
      value: {
        ...result.value,
        identity,
        data: {
          ...data,
          revision: identity,
          coordinates: new Float64Array(0),
          model: {
            ...model,
            id: model.id.replace(revision, identity),
            name: model.name?.replace(revision, identity) ?? null,
          },
        },
      },
    };
  }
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
    const entries = factories?.attachments;
    const installed = author.appearance?.attachments?.map(({ factory }) => {
      const implementation = entries && Object.hasOwn(entries, factory)
        ? entries[factory]
        : undefined;
      return implementation
        ? [implementation.region, implementation.revision] as const
        : null;
    });
    const binding = bound(context, input);
    const previous = dressing;
    dressing = {
      identity: input.identity,
      skin: binding.success ? { success: true, value: restore(binding.value.data) } : binding,
    };
    let result: ReturnType<typeof bake>;
    try {
      result = bake(context, {
        input: {
          preparation: input,
          author,
          size,
          ...(installed?.length && { installed }),
        },
      });
    } finally {
      dressing = previous;
    }
    if (!result.success) return result;
    const warnings = [
      ...sized ? [] : [notice(["size"], "a positive image edge in pixels", `No image has this edge, and ${size} pixels are drawn.`, asked)],
      ...result.warnings ?? [],
    ];
    return {
      success: true,
      value: result.value,
      ...warnings.length === 0 ? {} : { warnings },
    };
  };
  function skin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    binding?: IResult<IRegisteredBoundSkin>,
  ): IResult<IAutoMovieModelProducts.ISkin> {
    const result = readBound(context, input, binding);
    if (!result.success) return result;
    const { data, joints, meshes, palette } = result.value;
    const prepared = restore(data);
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
  function assembleDrawing(
    current: IAutoMovieCompilerQueryContext, input: IPreparation,
  ): ReturnType<IQueries["drawing"]> {
    const result = skin(current, input);
    if (!result.success) return result;
    const made = assemble(current, result.value.model);
    return passHumanFindings<IAutoMovieModelProducts.ISkin>(
      result, made.value && { ...result.value, model: made.value }, made,
    );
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
    const errors = checkHumanPartFactorySelections(
      input.parameters.design?.parts,
      factories,
    );
    if (errors.length)
      return humanResult<IAutoMovieModelProducts.ISkinArchive>(
        "human.encodeSkin", { success: false, value: null, errors },
      );
    const result: IResult<IAutoMovieModelProducts.ISkinArchive> = archive(context, input);
    if (!result.success) return {
      ...result, errors: result.errors.map((error) =>
        error.producer === "human.skin" ? { ...error, producer: "human.encodeSkin" } : error),
    };
    return result;
  }
  function wearer(
    current: IAutoMovieCompilerQueryContext,
    preparation: IPreparation,
    result: ReturnType<typeof surface>,
  ): IResult<IRegisteredWearer> {
    return current.service("human.skinWearer", (input) => {
      if (!result.success) return result;
      const { mesh, skeleton, bind } = result.value;
      const rig = registeredHumanSkinRig(skeleton, bind, input.identity);
      const { joints, frames } = registeredHumanWearerLandmarks(rig);
      const { leftUpperLeg: left, rightUpperLeg: right } = joints;
      const orientation: IRegisteredWearer["neutral"]["orientation"] = Object.fromEntries(
        (["hips", "spine", "chest", "upperChest"] as const)
          .filter((name) => joints[name])
          .map((name) => [name, AutoMovieGeometryQuaternion.identity()]),
      );
      if (!left || !right || left.z >= right.z) return {
        success: false, value: null,
        errors: [humanFinding("human.wearer", "unsupported", ["wearer", "restBones"],
          "native hip landmarks", "Missing or reflected native skin landmarks.")],
      };
      // Retain the same indexed rows and binary32 positions as the drawing.
      // Registered seams share their indices. Neutral tapes need no weights,
      // expression targets, folds or encoded skin archive.
      const { vertices: kept, rows } = AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(
        mesh.positions.length / 3,
        mesh.indices,
      );
      const allowed = garmentWearerOwners(mesh.owners);
      const positions = new Float32Array(3 * kept.length);
      const vertices: number[] = [];
      kept.forEach((from, row) => {
        if (allowed[mesh.coordinates[3 * from]!]) vertices.push(row);
        for (let axis = 0; axis < 3; ++axis)
          positions[3 * row + axis] = mesh.positions[3 * from + axis]!;
      });
      let obstacles: Pick<IRegisteredWearer["neutral"], "obstacles"> = {};
      if (input.branches?.length) {
        const anchors = new Map(rig.skeleton.bones.map(({ bone }) => [bone, frames[bone]!]));
        const extension = extendFigureRig({ type: "rig", id: input.identity, links: [] }, input.branches, undefined, anchors.keys());
        const pieces = new Map(bindFigureBranches(placeFigureBranches(extension, anchors)).map((
          piece,
        ) => [piece.name, piece.positions]));
        obstacles = figureBranchObstacles(extension.rig.links, (part) => pieces.get(part)!);
      }
      const neutral: IRegisteredWearer["neutral"] = {
        ...obstacles,
        positions, indices: Uint32Array.from(mesh.indices, (index) => rows[index]!),
        joints, pairs: HUMAN_GARMENT_PAIRS, frames, orientation,
      };
      return { success: true, value: { vertices, neutral: {
        ...neutral,
        rings: stateGarmentRings(
          neutral,
          () => ({ x: 1, y: 0, z: 0 }),
          (i: number): string => mesh.owners[mesh.coordinates[3 * kept[i]!]!]!,
        ),
      } } };
    }, preparation);
  }
  function posed(
    current: IAutoMovieCompilerQueryContext,
    registered: IResult<IRegisteredBoundSkin>,
    values: readonly IAutoMovieRigPose.IValue[],
  ): IResult<IRegisteredWearer> {
    return current.service("human.posedWearer", (stance) => {
      if (!registered.success) return registered;
      const result = poseGarmentWearer(restore(registered.value.data), stance);
      if (!result.success) return {
        success: false, value: null,
        errors: result.errors.map((error) =>
          humanFinding("human.posedWearer", "range", ["stance"], error.expected, error.reason)),
      };
      const { accepts, ...raw } = result.value;
      const neutral: Omit<typeof raw, "indices"> & { readonly indices: Uint32Array } = {
        ...raw,
        indices: raw.indices instanceof Uint32Array ? raw.indices : Uint32Array.from(raw.indices),
      };
      const vertices: number[] = [];
      for (let i = 0; i < neutral.positions.length / 3; ++i)
        if (!accepts || accepts(i)) vertices.push(i);
      return { success: true, value: { neutral, vertices }, ...(result.warnings?.length && {
        warnings: result.warnings.map(({ expected, reason }) => ({
          ...humanFinding("human.posedWearer", "range", ["stance"], expected, reason), severity: "warning" as const,
        })),
      }) };
    }, values);
  }
  const wearerSkin: IQueries["wearerSkin"] = (current, input, stated) => {
    const preparation = withCharts(current, input);
    const { value: deviation, warnings } = AutoMovieGeometryGarment.readWearerDeviation(
      "human.wearerSkin",
      stated,
    );
    const source = surface(current, preparation);
    const notices = [...warnings, ...source.warnings ?? []];
    if (!source.success)
      return { ...source, ...(notices.length && { warnings: notices }) };
    const neutral = wearer(current, preparation, source);
    if (neutral.warnings) notices.push(...neutral.warnings);
    if (!neutral.success)
      return { ...neutral, ...(notices.length && { warnings: notices }) };
    // The neutral wearer already has the retained indices and binary32
    // positions of the skin. Contact needs no material charts of its own.
    const reduced = current.service("human.wearerContact", ({ positions, indices }) =>
      AutoMovieGeometryMeshReduction.reduce(positions, indices, deviation), neutral.value.neutral);
    const registered = bound(current, preparation, source);
    if (registered.warnings) notices.push(...registered.warnings);
    if (!registered.success)
      return { ...registered, ...(notices.length && { warnings: notices }) };
    const { bodyMesh, restBones } = restore(registered.value.data);
    return {
      success: true,
      value: {
        mesh: bodyMesh,
        rest: restBones,
        frames: neutral.value.neutral.frames!,
        ...reduced,
        deviation,
      },
      ...(notices.length && { warnings: notices }),
    };
  };
  // The legs carry the skin of the hips. Below the crotch they part into two
  // outlines, which no torso reading accepts.
  const sections: IQueries["sections"] = (context, input) => {
    const result = surface(context, input, "surface");
    if (!result.success) return result;
    const { positions, indices, coordinates, owners } = result.value.mesh;
    const warnings = [
      ...result.warnings ?? [],
      ...prepareHumanSkinSurface.notices("human.bodySections", result.value.options.diagnostics ?? []),
    ];
    return {
      success: true,
      ...(warnings.length && { warnings }),
      value: AutoMovieGeometryMeshExtract.prepareUpright(
        {
          positions: Array.from(positions),
          indices: Array.from(indices),
          coordinates: Array.from(coordinates),
          owners,
        },
        (owner) => garmentWearerOwners([owner])[0]!,
      ),
    };
  };
  return {
    skin,
    drawing: (current, input) => input.construction.detail === "draw"
      ? current.service("human.drawSkin", (request) => assembleDrawing(current, request), input)
      : assembleDrawing(current, input),
    encode,
    appearance,
    sections,
    wearerSkin,
    wearer: (current, input, stance, draw) => {
      const preparation = withCharts(current, input);
      // A scene fits and then draws the same person in one request. A pose
      // needs the binding immediately. Neutral measurements need only rows.
      if (stance?.length) {
        const binding = bound(current, preparation);
        draw?.(() => skin(current, input, binding));
        return posed(current, binding, stance);
      }
      const source = surface(current, preparation);
      draw?.(() => skin(current, input, bound(current, preparation, source)));
      return wearer(current, preparation, source);
    },
  };
}
type IPreparation = IAutoMovieModelProducts.ISkinPreparation;

type IResult<Value> = IAutoMovieResult<Value, ReturnType<typeof humanFinding>, null>;

// The anatomical palette differs from the drawing in its toe channels.
interface IRegisteredBoundSkin extends Pick<
  IAutoMovieModelProducts.ISkin,
  "joints" | "meshes"
> {
  readonly identity: string;
  readonly data: Omit<
    IAutoMovieHumanPreparedSkin,
    "coordinate" | "locate" | "instantiate"
  >;
  readonly palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">;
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

interface IRegisteredWearer {
  readonly neutral: IAutoMovieModelProducts["wearer"];
  readonly vertices: readonly number[];
}

interface IQueries {
  drawing(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IAutoMovieResult<IAutoMovieModelProducts.ISkin, ReturnType<typeof humanFinding>, IAutoMovieModelProducts.ISkin | null>;
  sections(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
  ): IResult<IAutoMovieModelProducts.IBodySections>;
  wearer(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    stance?: readonly IAutoMovieRigPose.IValue[],
    draw?: (read: () => ReturnType<IQueries["skin"]>) => void,
  ): IResult<IRegisteredWearer>;
  wearerSkin(
    context: IAutoMovieCompilerQueryContext,
    input: IPreparation,
    deviation?: number,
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
  readBorder: typeof shoulderBorder,
  observe: IAutoMovieCompilerQueryContext["observe"],
  keep: IAutoMovieCompilerQueryContext["keep"],
): IResult<IRegisteredBoundSkin> {
  const { identity } = input;
  let binding: ReturnType<typeof bindRegisteredHumanSkin>;
  try {
    binding = bindRegisteredHumanSkin({
      ...source,
      options: {
        ...source.options,
        ...prepareHumanSkinSurface.binding(input),
        ...(observe && { observe }),
        ...(keep && { keep }),
      },
    }, identity, readBorder);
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
  const {
    coordinate: _coordinate,
    locate: _locate,
    instantiate: _instantiate,
    stages: _stages,
    ...rest
  } = binding.prepared;
  return {
    success: true,
    value: {
      identity,
      data: {
        ...rest,
        stages: [],
      },
      joints,
      meshes,
      palette: { joints: names, boneIndices },
    },
  };
}
