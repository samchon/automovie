import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBone } from "./IHumanBone";
import type { IHumanFaceSkinInput } from "./IHumanFaceSkinInput";
import type { IHumanSkinChain } from "./IHumanSkinChain";
import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";
import { deriveHumanTongueRig } from "./deriveHumanTongueRig";
import { placeHumanBones } from "./placeHumanBones";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

/**
 * State every chain of links that carries a soft part: the tongue, which follows from the mouth,
 * and those that are given as data.
 *
 * @param jaw The jaw bone's place and turn at rest.
 * @param bones The bones of the skeleton, each after its parent.
 * @param notes Takes an entry for what of a chain is not drawn as stated.
 * @returns The chains by the name that a piece asks for.
 */
export function stateHumanSkinChains({ mouth, gains, chains = [], jaw, bones, notes }:
  Pick<IPrepareHumanSkinOptions, "mouth" | "gains" | "chains"> & {
    readonly jaw: IHumanFaceSkinInput["jawFrame"];
    readonly bones: readonly Pick<IHumanBone, "bone" | "parent" | "rest">[];
    readonly notes: IAutoMovieConstructionDiagnostic[];
  },
): ReadonlyMap<string, IHumanSkinChainRig> {
  const { weigh, helpers, motions, expressionJoints, floor } =
    deriveHumanTongueRig(mouth.tongue, jaw, undefined, mouth, gains);
  const floorBinding: ReturnType<typeof prepareHumanMouthLiningBinding> | null =
    mouth.teeth.length > 0 ? prepareHumanMouthLiningBinding(mouth) : null;
  return new Map<string, IHumanSkinChainRig>([
    ["tongue", {
      helpers,
      ...(floorBinding !== null && { anchors: ["head"] }),
      motions,
      expressionJoints,
      floor,
      thickness: (mouth.tongue.dorsum - mouth.tongue.floor) / 1000,
      weigh: ({ positions }) => (v) => {
        const px: number = positions[3 * v]!;
        const py: number = positions[3 * v + 1]!;
        const pz: number = positions[3 * v + 2]!;
        const chainWeights: ReadonlyMap<string, number> = weigh([px, py, pz]);
        if (floorBinding === null) return chainWeights;
        // The posterior tongue root rests on the hyoid/pharyngeal floor, whose
        // jaw share fades smoothly to `head` along the same law as the mouth lining.
        const jawShare: number = floorBinding([
          1000 * px,
          Math.min(1000 * py, mouth.tongue.floor),
          1000 * pz,
        ]).share;
        if (jawShare >= 1) return chainWeights;
        const blended: [string, number][] = [];
        if (jawShare > 0) {
          for (const [joint, weight] of chainWeights) {
            const scaled: number = jawShare * weight;
            if (scaled > 0) blended.push([joint, scaled]);
          }
        }
        blended.push(["head", 1 - jawShare]);
        return blended;
      },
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
    placeHumanBones([...bones, ...links]).map(({ bone, worldPosition }) => [bone, worldPosition]),
  );
  const bars = links.map(({ bone }): (readonly [IAutoMovieVector3, IAutoMovieVector3])[] => {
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
      return (v) => links.flatMap(({ bone }, k): (readonly [string, number])[] => {
        const weight: number = weights[k]![v]!;
        return weight > 0 ? [[bone, weight]] : [];
      });
    },
  };
}
