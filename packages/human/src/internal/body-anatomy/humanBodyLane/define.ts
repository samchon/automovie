import type { AutoMovieVector3Tuple, IAutoMovieConstructionNode, IAutoMovieConstructionView, IAutoMovieHumanBodyLane, IAutoMovieHumanBodyTree, IAutoMovieHumanHandAttachment, IAutoMovieHumanNamedSource, IAutoMovieHumanSourceDefinition, IAutoMovieHumanSourceRealization, IAutoMovieHumanTrunkBuild, IAutoMovieLoftContract, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanBodyTree } from "../../../generation/AutoMovieHumanBodyTree";
import { AutoMovieHumanTrunkBuild } from "../../../generation/AutoMovieHumanTrunkBuild";

export function define(
  input: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieHumanBodyLane.IDefinition {
  const preparedDiagnostics: number = input.diagnostics?.length ?? 0;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...(input.diagnostics ?? []),
  ];
  const sources: IAutoMovieHumanNamedSource[] = [];
  const limits: IAutoMovieHumanBodyTree.ILimits = {
    ...LIMITS,
    gap: input.gap,
  };
  function view(
    name: string,
    result: IAutoMovieHumanSourceRealization,
  ): IAutoMovieConstructionView | null {
    sources.push({ name, result });
    diagnostics.push(...result.diagnostics);
    return result.view;
  }
  function original(
    name: string,
    definition: IAutoMovieHumanSourceDefinition,
  ): IAutoMovieConstructionView | null {
    return view(
      name,
      input.preparedSources?.get(name) ?? { ...definition, loft: null },
    );
  }
  function fold(
    part: IAutoMovieConstructionNode,
    partFace: string,
    hostFace: string,
    f: IAutoMovieHumanBodyLane.IFold,
    cap: number,
  ): IAutoMovieHumanBodyTree.IFold {
    return {
      part,
      partFace,
      hostFace,
      search: { phase: f.search.phi, from: f.search.from, to: f.search.to },
      radius: f.radius,
      cap: f.cap ?? cap,
    };
  }

  // Exterior domains stop at the shared regular neck. The retained source
  // support above it preserves the original lower polynomial, not a dome.
  const trunk: IAutoMovieHumanTrunkBuild.IOutput =
    input.preparedTrunk ??
    AutoMovieHumanTrunkBuild.define(
      AutoMovieHumanTrunkBuild.withHead(
        input.trunk,
        input.head === undefined
          ? undefined
          : {
              part: input.head.source.massPart,
              crown: input.head.skeleton.crown,
            },
        diagnostics,
      ),
    );
  diagnostics.push(...trunk.diagnostics);
  sources.push(...trunk.sources);
  for (const [name, raw] of input.preparedSources ?? []) {
    const source: IAutoMovieHumanNamedSource | undefined =
      trunk.sources.filter((entry) => entry.name === name).at(-1);
    if (source === undefined || raw === source.result) continue;
    sources.push({ name, result: raw });
    diagnostics.push(
      ...raw.diagnostics.slice(source.result.diagnostics.length),
    );
  }
  let root: IAutoMovieConstructionNode | null = trunk.trunk;

  // Both originals already own the same whole regular boundary and jets.
  if (input.head !== undefined && root !== null && trunk.trunk !== null)
    root = {
      type: "continue",
      name: `continue.${input.head.face}.${trunk.trunk.name}`,
      host: root,
      hostFace: trunk.trunk.name,
      hostEnd: "top",
      part: input.head.root,
      partFace: input.head.face,
      partEnd: "bottom",
    };

  // The legs' rails stay either side of the perineum.
  const hips: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
    input.sides.left.leg.bones.hip,
    input.sides.right.leg.bones.hip,
  ];
  const perineum: number = distance(hips[0], hips[1]) / 2;

  for (const name of ["left", "right"] as const) {
    const side: IAutoMovieHumanBodyLane.ISide = input.sides[name];

    // A host and its digits: each web capped at half the gap to its
    // nearest neighbour's base.
    function branches<T extends IAutoMovieHumanBodyLane.IDigit | IAutoMovieHumanBodyLane.IToe>(
      host: IAutoMovieConstructionView | null,
      list: readonly T[],
      sourceOf: (branch: T) => IDefineBranchesSourceOfResult,
    ): IAutoMovieConstructionNode | null {
      let tree: IAutoMovieConstructionNode | null = host;
      for (const branch of list) {
        const source: ReturnType<typeof sourceOf> = sourceOf(branch);
        const digit: IAutoMovieConstructionView | null = original(
          source.name,
          branch.definition,
        );
        if (digit === null || tree === null || host === null) continue;
        const base: AutoMovieVector3Tuple = source.centres[0]!;
        let nearest: number = Infinity;
        for (const other of list)
          if (other !== branch)
            nearest = Math.min(nearest, distance(base, sourceOf(other).centres[0]!));
        tree = AutoMovieHumanBodyTree.join(
          tree,
          fold(
            digit,
            digit.name,
            host.name,
            branch.fold,
            nearest === Infinity ? branch.fold.radius : nearest / 2,
          ),
          limits,
        );
      }
      return tree;
    }

    // The leg on its foot and toes, then onto the trunk.
    const leg: IAutoMovieConstructionView | null = original(
      `leg.${name}`,
      side.leg.definition,
    );
    const foot: IAutoMovieConstructionView | null = original(
      side.foot.name,
      side.footDefinition,
    );
    const toes: IAutoMovieConstructionNode | null = branches(
      foot,
      side.toes,
      (branch: IAutoMovieHumanBodyLane.IToe): IAutoMovieHumanBodyLane.IToe["toe"] =>
        branch.toe,
    );
    if (leg !== null && root !== null && trunk.trunk !== null) {
      const lower: IAutoMovieConstructionNode =
        foot === null || toes === null
          ? leg
          : AutoMovieHumanBodyTree.join(
              toes,
              fold(
                leg,
                leg.name,
                foot.name,
                side.leg.foot,
                side.leg.foot.radius,
              ),
              limits,
            );
      root = AutoMovieHumanBodyTree.join(
        root,
        fold(lower, leg.name, trunk.trunk.name, side.leg.trunk, perineum),
        limits,
      );
    }

    // The arm with its hand onto the trunk.
    const arm: IAutoMovieConstructionView | null = original(
      `arm.${name}`,
      side.arm.definition,
    );
    const fingers: IAutoMovieConstructionNode | null = branches(
      arm,
      side.fingers,
      (
        branch: IAutoMovieHumanBodyLane.IDigit,
      ): IAutoMovieHumanBodyLane.IDigit["digit"] => branch.digit,
    );
    if (
      arm !== null &&
      fingers !== null &&
      root !== null &&
      trunk.trunk !== null
    )
      root = AutoMovieHumanBodyTree.join(
        root,
        fold(
          fingers,
          arm.name,
          trunk.trunk.name,
          side.arm.trunk,
          side.arm.trunk.radius,
        ),
        limits,
      );
  }
  // Composite mass parents already contain the same leg originals here.
  for (const mass of trunk.masses) {
    if (root === null) break;
    const fold: IAutoMovieHumanBodyTree.IFold | null =
      AutoMovieHumanBodyTree.massFold(mass, sources, diagnostics);
    if (fold !== null) root = AutoMovieHumanBodyTree.join(root, fold, limits);
  }
  const handAttachments: IAutoMovieHumanHandAttachment.IConnection[] = [
    "left",
    "right",
  ].flatMap((side: string): IAutoMovieHumanHandAttachment.IConnection[] =>
    input.sides[side as "left" | "right"].fingers.flatMap(
      (
        digit: IAutoMovieHumanBodyLane.IDigit,
      ): IAutoMovieHumanHandAttachment.IConnection[] =>
        digit.digit.attachment === undefined ? [] : [digit.digit.attachment],
    ),
  );
  const sourceParts: ReadonlyMap<string, IAutoMovieViewPart> =
    AutoMovieHumanBodyTree.context(input.head?.source.sources, sources);
  diagnostics.push(...(input.diagnostics?.slice(preparedDiagnostics) ?? []));
  root = AutoMovieHumanBodyTree.sources(root, sourceParts, diagnostics);
  return { root, limits, diagnostics, sources, handAttachments, sourceParts };
}

/*
 * The joins' trace limits: 64 traced points and blend columns per fold; a
 * curve gap far under the sections' own representation error (about 0.01 mm);
 * and the least angle between the two skins, asin(0.01), under which that
 * error `e` moves the curve by `e / sin(alpha)` past 1 mm.
 */
const LIMITS: Omit<IAutoMovieHumanBodyTree.ILimits, "gap"> = {
  count: 64,
  tolerance: 1e-6,
  grazing: Math.asin(0.01),
};

/*
 * The distance of two points, mm.
 */
function distance(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

interface IDefineBranchesSourceOfResult {
  name: string;
  centres: readonly AutoMovieVector3Tuple[];
}
