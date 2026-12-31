import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanLidRig } from "../eye-rig/IHumanLidRig";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { deriveHumanLidRig } from "../eye-rig/deriveHumanLidRig";
import { listHumanLidShares } from "../eye-rig/listHumanLidShares";
import { prepareHumanLidTargets } from "../eye-rig/prepareHumanLidTargets";
import { weighHumanLids } from "../eye-rig/weighHumanLids";
import type { IHumanFaceRegion } from "../face-motion/IHumanFaceRegion";
import { moveHumanFaceSkin } from "../face-motion/moveHumanFaceSkin";
import { raiseHumanNeckCords } from "../face-motion/raiseHumanNeckCords";
import { readHumanFaceRegion } from "../face-motion/readHumanFaceRegion";
import { shareHumanJawSkin } from "../face-motion/shareHumanJawSkin";
import { shareHumanLidSkin } from "../face-motion/shareHumanLidSkin";
import type { shoulderBorder } from "../figure-rig/shoulderBorder";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { activateHumanCalves } from "../muscle-bellies/activateHumanCalves";
import type { IHumanRim } from "../skin-net/IHumanRim";
import { HUMAN_EYE_POCKET_OWNERS } from "./HUMAN_EYE_POCKET_OWNERS";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanFaceSkin } from "./IHumanFaceSkin";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkeleton } from "./IHumanSkeleton";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";
import type { IHumanSkinStageObserver } from "./IHumanSkinStageObserver";
import { applyHumanFaceGains } from "./applyHumanFaceGains";
import { quantizeSkinWeightRowU16 } from "./archive/quantizeSkinWeightRowU16";
import { deriveHumanJawSlides } from "./deriveHumanJawSlides";
import { fillHumanMouthLining } from "./fillHumanMouthLining";
import { identifyHumanBodyRows } from "./identifyHumanBodyRows";
import { leastHumanShift } from "./leastHumanShift";
import { pairHumanFissureSides } from "./pairHumanFissureSides";
import { pairHumanSides } from "./pairHumanSides";
import { prepareHumanJawPose } from "./prepareHumanJawPose";
import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";
import { prepareHumanJawTargets } from "./prepareHumanJawTargets";
import { prepareHumanLipContact } from "./prepareHumanLipContact";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";
import { prepareHumanMixTargets } from "./prepareHumanMixTargets";
import { prepareHumanMouthTargets } from "./prepareHumanMouthTargets";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import type { prepareHumanTargetShape } from "./prepareHumanTargetShape";
import { readHumanGain } from "./readHumanGain";
import { selectHumanJawFace } from "./selectHumanJawFace";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";
import { splitHumanMouthLining } from "./splitHumanMouthLining";
import { stateHumanSkinRig } from "./stateHumanSkinRig";

/**
 * Bind the face: the lids, the jaw and the mouth's lining, and the targets and
 * joints of its expressions.
 *
 * The answer follows from the input alone, so a preparation may keep it
 * (`IHumanStageKeeper`). The observer sees the work and decides nothing.
 */
export function prepareHumanFaceSkin(
  input: IHumanFaceSkinInput,
  { lap, onSubStage: emitSubStage }: IHumanSkinStageObserver,
  shape: ReturnType<typeof prepareHumanTargetShape>,
  restPositions: Float32Array = Float32Array.from(input.mesh.positions),
  sharedPartners?: Int32Array,
  readBorder?: typeof shoulderBorder,
): IHumanFaceSkin {
  const {
    accuracy, mesh, normals, rig, helpers, correctives, eyeMeshes,
    jaw, jawFrame, mouth, faceLandmarks, gains, gaze, chains,
  } = input;
  const { positions, indices } = mesh;
  const vertexCount: number = positions.length / 3;
  const palette: string[] = [...input.palette];
  const paletteIndex: Map<string, number> = new Map(
    palette.map((joint: string, slot: number): [string, number] => [
      joint,
      slot,
    ]),
  );
  const { boneIndices, weights, free } = splitHumanMouthLining({
    positions,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    mouth,
    head: paletteIndex.get("head")!,
    jaw: paletteIndex.get("jaw")!,
    boneIndices: input.boneIndices,
    weights: input.weights,
  });
  const stride = 8 as const;

  // The skin of the head, and what of it the jaw moves.
  const tRim: number = emitSubStage === undefined ? 0 : performance.now();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  let materialRim: IHumanRim | undefined;
  const rimSides: Int8Array = readHumanMouthRimSides(
    mesh.indices,
    mesh.coordinates,
    mesh.owners,
    mesh.positions,
    notes,
    mesh.net,
    (rim) => { materialRim = rim; },
  );
  const lipContact: (z: number) => number = prepareHumanLipContact(
    mesh.positions,
    rimSides,
    mouth,
  );
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "rimAndContact",
      milliseconds: performance.now() - tRim,
    });
  }
  const tSplitJaw: number = emitSubStage === undefined ? 0 : performance.now();
  const region: IHumanFaceRegion = readHumanFaceRegion({
    positions: mesh.positions,
    indices: mesh.indices,
    coordinates: mesh.coordinates,
    owners: mesh.owners,
    palette,
    boneIndices,
    weights,
    rimSides,
    lipContact,
    stations: faceLandmarks,
  });
  shareHumanJawSkin(
    region,
    { positions, palette, boneIndices, weights },
    faceLandmarks,
  );
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "splitJaw",
      milliseconds: performance.now() - tSplitJaw,
      counts: {
        boundVertices: region.vertices.length,
      },
    });
  }

  // Each eye's lids turn about its globe and take their shares of the head's weight.
  const tLidRig: number = emitSubStage === undefined ? 0 : performance.now();
  const lids: IHumanLidRig | null =
    eyeMeshes.length === 0
      ? null
      : deriveHumanLidRig({
          positions: mesh.positions,
          gains,
          ...deriveHumanLidMargins(mesh, notes),
          ...shareHumanLidSkin(region, positions, faceLandmarks),
          eyes: eyeMeshes.flatMap(
            (
              globe: IAutoMovieHumanPreparedSkinEye,
            ): Parameters<typeof deriveHumanLidRig>[0]["eyes"] => {
              const bone: IHumanBone | undefined = rig.skeleton.bones.find(
                (b: IHumanBone): boolean => b.bone === globe.bone,
              );
              const centre = rig.jointPositions.get(globe.bone);
              if (bone === undefined || centre === undefined) return [];
              return [{
                bone: globe.bone as "leftEye" | "rightEye",
                rest: bone.rest,
                centre,
                globe: globe.mesh.positions,
              }];
            },
          ),
        }, notes);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceBinding",
      subStage: "lidRig",
      milliseconds: performance.now() - tLidRig,
      counts: {
        lidSides: lids?.sides.length ?? 0,
        lidHelpers: lids?.helpers.length ?? 0,
      },
    });
  }
  if (lids !== null) {
    const tLidWeigh: number =
      emitSubStage === undefined ? 0 : performance.now();
    for (const helper of lids.helpers) {
      paletteIndex.set(helper.bone, palette.length);
      palette.push(helper.bone);
    }
    weighHumanLids(lids, palette, boneIndices, weights, mesh);
    if (emitSubStage !== undefined) {
      let lidVertices: number = 0;
      for (const side of lids.sides) lidVertices += side.vertices.length;
      emitSubStage({
        stage: "faceBinding",
        subStage: "lidWeighAndHarmonic",
        milliseconds: performance.now() - tLidWeigh,
        counts: {
          lidVertices,
        },
      });
    }
  }
  const skeletonHelpers: IHumanHelper[] = [
    ...helpers,
    ...(lids?.helpers ?? []),
  ];
  lap("faceBinding");

  // Jaw weights and posed displacements share one harmonic solve operator
  // between the moving lip rims and the mucosa bound to each jaw.
  const tLining: number = emitSubStage === undefined ? 0 : performance.now();
  const liningField: IHumanMouthLiningField | null = fillHumanMouthLining({
    positions: mesh.positions,
    indices: mesh.indices,
    free,
    boneIndices,
    weights,
  });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "lining",
      subStage: "mouthLiningHarmonic",
      milliseconds: performance.now() - tLining,
      counts: {
        liningVertices: liningField?.vertices.length ?? 0,
      },
    });
  }
  lap("lining");

  // Quantize skin weights to their final U16 fixed points before baking
  // lid/jaw targets and self-contact so every inverse-skinned target
  // matches runtime skinning bit for bit.
  const quantFloored: Int32Array = new Int32Array(stride);
  const quantRemainder: Float64Array = new Float64Array(stride);
  const quantUsed: Uint8Array = new Uint8Array(stride);
  for (let v: number = 0; v < vertexCount; ++v)
    quantizeSkinWeightRowU16(
      weights,
      weights,
      stride * v,
      stride,
      quantFloored,
      quantRemainder,
      quantUsed,
    );

  // What hangs from the jaw slides with every one of these jaw motions, as the base of the tongue.
  const slides: ReadonlyMap<string, ReturnType<typeof deriveHumanJawSlides>> = new Map(
    helpers.filter(({ parent }) => parent === "jaw").map(({ bone }) =>
      [bone, deriveHumanJawSlides(jaw.channels, jawFrame.rotation, bone, accuracy)]),
  );

  const skeleton: IHumanSkeleton = {
    ...rig.skeleton,
    helpers: skeletonHelpers.map((helper: IHumanHelper): IHumanHelper => {
      const range: IHumanHelper.ISlide | undefined = slides.get(helper.bone)?.range;
      return range === undefined
        ? helper
        : {
            ...helper,
            slide: helper.slide === undefined
              ? range
              : {
                  min: AutoMovieGeometryVector3.add(helper.slide.min, range.min),
                  max: AutoMovieGeometryVector3.add(helper.slide.max, range.max),
                },
          };
    }),
    floors: chains.flatMap(({ floor }) => floor === null ? [] : [floor]),
  };

  // The muscles of the face move its skin. The pocket of the eye stands still, and the
  // lids keep what their own rig leaves to the face.
  const tCarry: number = emitSubStage === undefined ? 0 : performance.now();
  const hidden: boolean[] = mesh.owners.map((name: string): boolean =>
    HUMAN_EYE_POCKET_OWNERS.has(name),
  );
  const carried: IAutoMovieMeshMorphTarget[] = moveHumanFaceSkin(
    {
      accuracy,
      region,
      positions,
      stations: faceLandmarks,
      mobility: Float64Array.from(
        region.vertices,
        (v: number, row: number): number =>
          hidden[mesh.coordinates[3 * v]!]
            ? 0
            : region.head[row]! * (1 - (lids?.influence.get(v) ?? 0)),
      ),
    },
    notes,
  );
  const lined: ReadonlySet<number> = new Set(region.lining);
  carried.push(...raiseHumanNeckCords({
    accuracy,
    positions,
    normals,
    stations: faceLandmarks,
    joints: rig.jointPositions,
    outer: (v: number): boolean => !hidden[mesh.coordinates[3 * v]!] && !lined.has(v),
  }, notes));
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "muscles",
      milliseconds: performance.now() - tCarry,
      counts: {
        carriedTargets: carried.length,
        boundVertices: region.vertices.length,
      },
    });
  }
  const partners: Int32Array =
    sharedPartners ??
    (() => {
      const paired: Int32Array = pairHumanSides(positions, indices);
      pairHumanFissureSides(positions, indices, paired);
      return paired;
    })();
  applyHumanFaceGains(carried, gains, partners, leastHumanShift(accuracy));
  const channels = carried.map(({ name }) => name);
  const requested = gains && Object.keys(gains);
  const check = requested && requested.length > 0;
  const shares = check || lids?.sides.length ? listHumanLidShares() : [];
  if (check) {
    const moving = new Set(channels);
    for (const [name] of shares) {
      moving.add(name + "Left");
      moving.add(name + "Right");
    }
    for (const { motions } of chains)
      for (const { field } of motions) moving.add(field);
    for (const name of requested)
      if (!moving.has(name)) notes.push({
        node: "face",
        contract: "a strength belongs to a motion of the skin, the lids or the tongue",
        detail: `The face has no motion ${name} whose strength could change. The jaw and the eyeballs move by their own measures.`,
      });
  }
  // The rig is stated once, with all that a channel moves, so that every shape below is made in
  // the poses that are drawn.
  const skinRig: IAutoMovieSkinRig = stateHumanSkinRig({
    readBorder,
    skeleton,
    jointAxes: rig.jointAxes,
    restFrames: rig.restFrames,
    expressionJoints: [
      ...jaw.channels.map(
        (
          { channel, flexion, abduction, twist }: IHumanJawRig.IChannel,
        ): IHumanChannelMotion =>
          ({ channel, joint: "jaw", flexion, abduction, twist }),
      ),
      ...[...slides.values()].flatMap(({ motions }) => [...motions.values()]),
      ...chains.flatMap(({ expressionJoints }) => expressionJoints),
      ...(lids?.expressionJoints ?? []),
      ...gaze,
    ],
    channels: [...channels, ...activateHumanCalves.channels.map(({ id }) => id)],
  });
  const skinPoser: IHumanSkinPoser = prepareHumanSkinPoser(skinRig);
  const jawPalette: number = paletteIndex.get("jaw")!;
  const jawWeights: Float64Array = new Float64Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const off: number = stride * v;
    for (let k: number = 0; k < stride; ++k)
      if (boneIndices[off + k] === jawPalette)
        jawWeights[v] = jawWeights[v]! + weights[off + k]!;
  }
  // The lids' and the gaze's motion is the lid helpers' and their
  // correctives; the lid channels' targets keep the face beyond the lids.
  const lidTargets: IAutoMovieMeshMorphTarget[] =
    lids === null
      ? []
      : prepareHumanLidTargets({
          accuracy,
          rig: lids,
          skin: skinPoser,
          positions,
          // A lid's declared travel can differ by less than the skin cutoff.
          partners: !check || shares.every(([name]) =>
            readHumanGain(gains, name + "Left") === readHumanGain(gains, name + "Right"),
          ) ? partners : undefined,
          palette,
          boneIndices,
          weights,
          carried,
          gaze,
          shape,
          onSubStage: emitSubStage,
        });
  const redistributeJawBase: (vertex: number, share: number) => number =
    prepareHumanJawRedistribution(
      paletteIndex.get("head")!,
      jawPalette,
      boneIndices,
      weights,
      stride,
    );
  const redistributeJaw: (vertex: number, share: number) => number = (
    vertex: number,
    share: number,
  ): number => {
    redistributeJawBase(vertex, share);
    const base: number = stride * vertex;
    quantizeSkinWeightRowU16(
      weights,
      weights,
      base,
      stride,
      quantFloored,
      quantRemainder,
      quantUsed,
    );
    let jawWeight: number = 0;
    for (let k: number = 0; k < stride; ++k)
      if (boneIndices[base + k] === jawPalette) jawWeight += weights[base + k]!;
    return jawWeight;
  };
  const boundMesh: IAutoMovieMesh = identifyHumanBodyRows({
    positions,
    normals,
    uvs: null,
    indices,
    skin: {
      joints: palette,
      boneIndices,
      weights,
      method: "dual-quaternion",
      influences: stride,
      ...(correctives === undefined ? {} : { correctives }),
    },
  });

  const { face, articulation }: IHumanJawTargets =
    prepareHumanJawTargets({
      accuracy,
      face: selectHumanJawFace(carried, lids?.sides, shares),
      jaw,
      positions,
      restPositions,
      indices,
      jawWeights,
      redistributeJaw,
      liningField,
      lining: region.lining,
      rimSides,
      lipSides: region.lipSides,
      lipContact,
      mouth,
      shape,
      onSubStage: emitSubStage,
    });
  // The lips meet at their edges in the final skin, whatever draws them.
  const tMouth: number = emitSubStage === undefined ? 0 : performance.now();
  const inside: Uint8Array = new Uint8Array(vertexCount);
  for (const v of region.lining) inside[v] = 2;
  for (const v of liningField?.vertices ?? []) inside[v] = 1;
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({
    positions,
    indices,
    rimSides,
    materialRim,
    lining: inside,
    // The upper lip gives way up to the nose's base and the lower one down to the chin's edge.
    upper: { red: mouth.upper / 1000, reach: (mouth.subnasale - mouth.stomion) / 1000 },
    lower: { red: mouth.lower / 1000, reach: (mouth.stomion - mouth.menton[1]) / 1000 },
  });
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "lipSeal",
      milliseconds: performance.now() - tMouth,
      counts: {
        lipVertices: seal?.vertices.length ?? 0,
        rimEdges: seal?.edges.length ?? 0,
      },
    });
  }
  function listed(targets: readonly IAutoMovieMeshMorphTarget[]): number[] {
    // Fan expansion keeps the first occurrence of each seed.
    const seen: Uint8Array = new Uint8Array(vertexCount);
    const list: number[] = [];
    for (const { indices } of targets) {
      if (!indices) continue;
      for (let row: number = 0; row < indices.length; ++row) {
        const v: number = indices[row]!;
        if (seen[v]) continue;
        seen[v] = 1;
        list.push(v);
      }
    }
    return list;
  }
  const opening: IAutoMovieMeshMorphTarget | undefined = articulation.find(
    (t: IAutoMovieMeshMorphTarget): boolean => t.name === "jaw_open_corrective",
  );
  const full: number | undefined = jaw.channels.find(
    (channel: IHumanJawRig.IChannel): boolean => channel.channel === "jawOpen",
  )?.flexion;
  // Position shifts are in metres and changes of normals are unitless.
  // Compare the missed share, keeping one finding per operation.
  let missed = 0, row = -1;
  function onMiss(vertex: number, share: number): void {
    if (share > missed) {
      missed = share;
      row = vertex;
    }
  }
  function reportMiss(node: string, operation: string): void {
    if (missed === 0) return;
    notes.push({
      node,
      contract: "the skin blend reproduces the posed correction from rest",
      detail: `During ${operation} the blend at vertex ${row} left ${100 * missed}% of a requested change unresolved. Kept the limited rest correction.`,
    });
    missed = 0;
  }
  const expressions: IAutoMovieMeshMorphTarget[] = seal === null
    ? face
    : prepareHumanMouthTargets({
        accuracy,
        seal,
        positions,
        partners,
        gains,
        face,
        shape,
        onSubStage: emitSubStage,
        onUnresolvedClosure: (angles, tolerance) => {
          notes.push({
            node: "jaw", contract: "lip contact throughout jaw flexion",
            detail: `The pose reader bounds no interior maximum between consecutive samples at ${angles.join(", ")} degrees. The ${1000 * tolerance} mm allowance above endpoint separation remains unverified inside those intervals.`,
          });
        },
        ...(opening === undefined || full === undefined ? {} : {
          jaw: {
            corrective: opening,
            full,
            limit: jaw.flexionLimit,
            pose: prepareHumanJawPose({
              mesh: boundMesh,
              onMiss,
              rig: skinPoser,
              // A closed mouth moves the seal and the lips' own targets, and the
              // shade of a moved vertex reaches the ring round it.
              vertices: AutoMovieGeometryMeshInspectionOperations.spreadMeshVertices(
                indices,
                [...listed([...face, ...articulation]), ...seal.vertices],
                2,
              ),
            }),
          },
        }),
      }, notes);
  reportMiss("jaw", "mouth closure");
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "mouthTargets",
      milliseconds: performance.now() - tMouth,
      counts: {
        lipVertices: seal?.vertices.length ?? 0,
        directTargets: face.length,
        mouthTargets: expressions.length,
      },
    });
  }
  const targets: IAutoMovieMeshMorphTarget[] = [
    ...expressions,
    ...lidTargets,
    ...articulation,
  ];
  // A pair of expressions can fold skin that neither folds alone.
  const tMix: number = emitSubStage === undefined ? 0 : performance.now();
  const mixed: IAutoMovieMeshMorphTarget[] = targets.length === 0
    ? []
    : prepareHumanMixTargets({
        onMiss,
        accuracy,
        restPositions,
        mesh: { ...boundMesh, targets },
        rig: skinPoser,
        channels: jaw.channels.map(
          ({ channel }: IHumanJawRig.IChannel): string => channel,
        ),
        // Those that turn with the jaw or the lids, and those of every target.
        vertices: [
          ...[...jawWeights.keys()].filter((v: number): boolean => jawWeights[v]! > 0),
          ...(lids?.sides ?? []).flatMap((side) => [
            ...side.vertices,
            ...(side.surface?.vertices ?? []),
          ]),
          ...listed(targets),
        ],
        seen: Uint8Array.from(
          { length: vertexCount },
          (_: unknown, v: number): number =>
            hidden[mesh.coordinates[3 * v]!] ? 0 : 1,
        ),
        held: Uint8Array.from(rimSides, (side: number): number =>
          side === 0 ? 0 : 1,
        ),
        partners,
        shape,
        onSubStage: emitSubStage,
      });
  reportMiss("face", "combined expressions");
  targets.push(...mixed);
  if (emitSubStage !== undefined) {
    emitSubStage({
      stage: "faceUnits",
      subStage: "mixTargets",
      milliseconds: performance.now() - tMix,
      counts: { correctives: mixed.length },
    });
  }
  for (const { eye, surface } of lids?.sides ?? []) {
    if (!surface?.pierced.size) continue;
    notes.push({
      node: eye,
      contract: "the edges of the lids stay outside the globe",
      detail: `${surface.pierced.size} vertices along the edges of the lids of the ${HUMAN_JOINT_TABLE.get(eye)?.side ?? "left"} eye enter the globe while the eye turns or closes. The lids are drawn there all the same.`,
    });
  }
  return {
    palette,
    boneIndices,
    weights,
    rig: skinRig,
    targets,
    notes,
  };
}
