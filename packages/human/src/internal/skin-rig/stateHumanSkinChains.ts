import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySkinning,
  AutoMovieGeometrySolidQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBone } from "./IHumanBone";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanSkinChain } from "./IHumanSkinChain";
import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { leastHumanShift } from "./leastHumanShift";
import { placeHumanBones } from "./placeHumanBones";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

/**
 * State every chain of links that carries a soft part: the tongue, which follows from the mouth,
 * and those that are given as data.
 *
 * The tongue's skin joints stay strictly its own helpers under the jaw bone
 * (disjoint from the body's skeleton). To keep the posterior tongue root
 * anchored to the stationary pharyngeal floor as the jaw opens, driven targets
 * on the tongue mesh counter-rotate root vertices before skinning by
 * `-(1 - s) * flexion`, where `s` is the mouth-floor jaw share
 * (`prepareHumanMouthLiningBinding`).
 *
 * @param jaw The jaw bone's place and turn at rest.
 * @param jawRig The jaw's pivot, channel flexions and flexion limit.
 * @param accuracy Greatest error of a point of the drawn skin that is allowed, metres.
 * @param bones The bones of the skeleton, each after its parent.
 * @param notes Takes an entry for what of a chain is not drawn as stated.
 * @returns The chains by the name that a piece asks for.
 */
export function stateHumanSkinChains({ mouth, gains, chains = [], jaw, jawRig, accuracy, bones, notes }:
  Pick<IPrepareHumanSkinOptions, "mouth" | "gains" | "chains"> & {
    readonly jaw: IHumanFaceSkinInput["jawFrame"];
    readonly jawRig?: Pick<IHumanJawRig, "bone" | "pivot" | "flexionLimit" | "channels">;
    readonly accuracy?: number;
    readonly bones: readonly Pick<IHumanBone, "bone" | "parent" | "rest">[];
    readonly notes: IAutoMovieConstructionDiagnostic[];
  },
): ReadonlyMap<string, IHumanSkinChainRig> {
  const { weigh, helpers, motions, expressionJoints, floor } =
    deriveHumanTongueRig(mouth.tongue, jaw, undefined, mouth, gains);
  const floorBinding: ReturnType<typeof prepareHumanMouthLiningBinding> | null =
    mouth.teeth.length > 0 && jawRig !== undefined
      ? prepareHumanMouthLiningBinding(mouth)
      : null;
  const openChannel: IHumanJawRig.IMotion | undefined = jawRig?.channels.reduce<
    IHumanJawRig.IMotion | undefined
  >(
    (
      best: IHumanJawRig.IMotion | undefined,
      current: IHumanJawRig.IMotion,
    ): IHumanJawRig.IMotion | undefined =>
      current.flexion > 0 && (best === undefined || current.flexion > best.flexion)
        ? current
        : best,
    undefined,
  );
  const openFlexion: number | undefined = openChannel?.flexion;
  const leastShift: number = accuracy === undefined
    ? 1e-5
    : leastHumanShift(accuracy);
  const tongueTargets: IHumanSkinChainRig["targets"] =
    floorBinding === null || jawRig === undefined || openFlexion === undefined || openFlexion <= 0
      ? undefined
      : ({ positions }): readonly IAutoMovieMeshMorphTarget[] => {
          const count: number = positions.length / 3;
          const [pivotX, pivotY, pivotZ]: readonly number[] = jawRig.pivot;
          const limit: number = jawRig.flexionLimit;
          const levels: number[] = [
            0.5,
            1,
            ...(limit > openFlexion ? [limit / openFlexion] : []),
          ];
          const rootVerts: number[] = [];
          const rootShares: number[] = [];
          for (let v: number = 0; v < count; ++v) {
            const px: number = positions[3 * v]!;
            const py: number = positions[3 * v + 1]!;
            const pz: number = positions[3 * v + 2]!;
            const share: number = floorBinding([
              1000 * px,
              Math.min(1000 * py, mouth.tongue.floor),
              1000 * pz,
            ]).share;
            if (share < 1) {
              rootVerts.push(v);
              rootShares.push(share);
            }
          }
          if (rootVerts.length === 0) return [];
          const built: IAutoMovieMeshMorphTarget[] = [];
          levels.forEach((level: number, n: number): void => {
            const theta: number = level * openFlexion;
            const indices: number[] = [];
            const shifts: number[] = [];
            for (let i: number = 0; i < rootVerts.length; ++i) {
              const v: number = rootVerts[i]!;
              const share: number = rootShares[i]!;
              const rx: number = positions[3 * v]! - pivotX!;
              const ry: number = positions[3 * v + 1]! - pivotY!;
              const rz: number = positions[3 * v + 2]! - pivotZ!;
              const q: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.fromAxisAngle(
                [0, 0, -1],
                -(1 - share) * theta,
              );
              const rot: AutoMovieVector3Tuple = AutoMovieGeometrySolidQuaternion.rotate(q, [rx, ry, rz]);
              const dx: number = rot[0] - rx;
              const dy: number = rot[1] - ry;
              const dz: number = rot[2] - rz;
              if (AutoMovieGeometryMath.hypot(dx, dy, dz) <= leastShift)
                continue;
              indices.push(v);
              shifts.push(dx, dy, dz);
            }
            if (indices.length === 0) return;
            const points: IAutoMovieDrivenCurvePoint[] = [
              { source: (levels[n - 1] ?? 0) * openFlexion, output: 0 },
              { source: theta, output: 1 },
            ];
            if (n + 1 < levels.length)
              points.push({ source: levels[n + 1]! * openFlexion, output: 0 });
            built.push({
              name: `tongue_floor_jaw_${n + 1}`,
              indices,
              positions: shifts,
              normals: null,
              weight: {
                factors: [
                  { coordinate: { of: jawRig.bone, axis: "flexion" }, curve: { points } },
                ],
              },
            });
          });
          return built;
        };
  return new Map<string, IHumanSkinChainRig>([
    ["tongue", {
      helpers,
      motions,
      expressionJoints,
      floor,
      thickness: (mouth.tongue.dorsum - mouth.tongue.floor) / 1000,
      weigh: ({ positions }) => (v) =>
        weigh([positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]),
      ...(tongueTargets !== undefined && { targets: tongueTargets }),
    }],
    ...chains.flatMap((chain): [string, IHumanSkinChainRig][] => {
      const stated: IHumanSkinChainRig | undefined = stateChain(chain, bones, notes);
      return stated ? [[chain.name, stated]] : [];
    }),
  ]);
}

/**
 * A chain weighs its part by the heat of its links.
 *
 * @returns `undefined` where a link hangs from nothing, since its place at rest is then unknown.
 */
function stateChain(
  { name, links, ends, motions, floor, thickness }: IHumanSkinChain,
  bones: readonly Pick<IHumanBone, "bone" | "parent" | "rest">[],
  notes: IAutoMovieConstructionDiagnostic[],
): IHumanSkinChainRig | undefined {
  const known: Set<string> = new Set(bones.map(({ bone }) => bone));
  for (const { bone, parent } of links) {
    if (!known.has(parent)) {
      notes.push({
        node: name,
        contract: "a link of a chain hangs from one that stands before it",
        detail: `The link ${bone} of the chain ${name} hangs from ${parent}, which stands neither in the skeleton nor before it in the chain. The chain is left out.`,
      });
      return undefined;
    }
    known.add(bone);
  }
  const own: ReadonlySet<string> = new Set(links.map(({ bone }) => bone));
  for (const joint of new Set(motions.map((motion) => motion.joint)))
    if (!own.has(joint)) notes.push({
      node: name,
      contract: "a chain moves its own links",
      detail: `The chain ${name} states a motion of ${joint}, which is none of its links. The motion counts only where the skeleton has such a joint.`,
    });
  const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    placeHumanBones([...bones, ...links]).map(({ bone, worldPosition }) => [
      bone,
      worldPosition,
    ]),
  );
  const bars = links.map((
    { bone },
  ): (readonly [IAutoMovieVector3, IAutoMovieVector3])[] => {
    const from: IAutoMovieVector3 = places.get(bone)!;
    const end: IAutoMovieVector3 | undefined = ends?.[bone];
    const to: readonly IAutoMovieVector3[] = [
      ...links.filter(({ parent }) => parent === bone).map((next) => places.get(next.bone)!),
      ...(end ? [end] : []),
    ];
    return (to.length ? to : [from]).map((place) => [from, place] as const);
  });
  return {
    helpers: links,
    expressionJoints: motions,
    floor: floor ?? null,
    motions: [],
    thickness,
    weigh: ({ name: piece, positions, indices }) => {
      const { weights, blind } = AutoMovieGeometrySkinning.weighBones(
        { positions: Array.from(positions), indices },
        bars,
      );
      if (blind.length) notes.push({
        node: piece,
        contract: "a surface sees a link of its chain from inside",
        detail: `${blind.length} pieces of ${piece} see no link of the chain ${name} from inside, the first of them at vertex ${blind[0]}. Each follows the links nearest to it.`,
      });
      return (v) => links.flatMap((
        { bone },
        k,
      ): (readonly [string, number])[] => {
        const weight: number = weights[k]![v]!;
        return weight > 0 ? [[bone, weight]] : [];
      });
    },
  };
}
