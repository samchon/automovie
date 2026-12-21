import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionView,
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanNamedSource,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieLoftContract,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";
import { humanResultFailure } from "../../result/humanResultFailure";
import { humanGlutealCutRecords } from "../../trunk/gluteal-cut/humanGlutealCutRecords";
import { humanSeatReliefApply } from "../../trunk/seat-relief/humanSeatReliefApply";
import { humanTrunkBuildDefine } from "../../trunk/trunk-build/humanTrunkBuildDefine";
import { humanTrunkBuildWithHead } from "../../trunk/trunk-build/humanTrunkBuildWithHead";
import { humanBodyTreeContext } from "../body-tree/humanBodyTreeContext";
import { humanBodyTreeJoin } from "../body-tree/humanBodyTreeJoin";
import { humanBodyTreeMassFold } from "../body-tree/humanBodyTreeMassFold";
import { humanBodyTreeSources } from "../body-tree/humanBodyTreeSources";

/**
 * Build the production source parts and tree, without realizing joins or
 * final skin.
 */
export function humanBodyLaneDefine(
  input: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieResult<IAutoMovieHumanBodyLane.IDefinition, IAutoMovieGeometryError, null> {
  const preparedDiagnostics: number = input.diagnostics?.length ?? 0;
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...(input.diagnostics ?? []),
    ...(input.head?.source.diagnostics ?? []),
  ];
  // Rejected dome attachments have no tree node to report them later.
  for (const attempt of input.head?.source.attachments ?? [])
    if (attempt.error !== null)
      diagnostics.push({
        producer: attempt.name,
        level: 3,
        contract: "head attachment",
        detail: attempt.error,
      });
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
      search: {
        phase: f.search.phi,
        from: f.search.from,
        to: f.search.to,
        ...(f.search.phases === undefined ? {} : { phases: f.search.phases }),
      },
      radius: f.radius,
      cap: f.cap ?? cap,
    };
  }

  // A narrow band can be shorter than one display step. Give each rail
  // an interior neighbour to show both turning ends of its G2 section.
  function arcJoin(join: IAutoMovieConstructionJoin): IAutoMovieConstructionJoin {
    return {
      ...join,
      rows: Math.max(3, join.rows),
      parameter: { type: "arc", rail: "station" },
    };
  }

  // Exterior domains stop at the shared regular neck. The retained source
  // support above it preserves the original lower polynomial, not a dome.
  const trunk: IAutoMovieHumanTrunkBuild.IOutput =
    input.preparedTrunk ??
    humanTrunkBuildDefine(
      humanTrunkBuildWithHead(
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

  const handAttachments: IAutoMovieHumanHandAttachment.IConnection[] = [];
  for (const name of ["left", "right"] as const) {
    const side: IAutoMovieHumanBodyLane.ISide = input.sides[name];

    // Split the available web equally between adjacent folds. A hand
    // fold's radius is the measured half breadth before burial in the
    // palm. Toe sources supply their own root clearance convention.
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
        let cap: number | undefined = branch.fold.cap;
        if (cap === undefined) {
          const base: AutoMovieVector3Tuple = source.centres[0]!;
          let nearest: number = Infinity;
          for (const other of list) {
            if (other === branch) continue;
            const distance: number = AutoMovieGeometrySolidVector.distance(
              base,
              sourceOf(other).centres[0]!,
            );
            nearest = Math.min(
              nearest,
              branch.type === "digit"
                ? distance - branch.fold.radius - other.fold.radius
                : distance,
            );
          }
          // A quarter-circle fillet runs one radius along each wall.
          // Stay inside that footprint even at an acute finger cleft.
          const gap: number = nearest === Infinity
            ? branch.fold.radius
            : nearest / 2;
          cap =
            branch.type === "digit" ? Math.min(gap, branch.fold.radius) : gap;
        }
        const join: IAutoMovieConstructionJoin = humanBodyTreeJoin(
          tree,
          fold(digit, digit.name, host.name, branch.fold, cap),
          limits,
          // On a sloping forefoot a toe can leave and re-enter the dome
          // along one phase line. Follow the intersection through that turn.
          { type: "arc" },
        );
        // A finger crosses the palm obliquely. Equal phase steps can
        // crowd one side of the web and span the opposite bend in a
        // single chord. Space columns by length along the intersection.
        // As in humanRootMergeJoin, narrow both rails together wherever
        // the nominal web width folds over the local bend.
        tree = branch.type === "digit"
          ? arcJoin({ ...join, clamp: true })
          : join;
      }
      return tree;
    }

    // The leg on its foot and toes, then onto the trunk.
    // A prepared leg already carries the seat its own build gave it.
    const legSource: IAutoMovieHumanSourceDefinition =
      input.preparedSources?.get(`leg.${name}`) ??
      humanSeatReliefApply(side.leg.definition, trunk.legReliefs[name]);
    const leg: IAutoMovieConstructionView | null = original(
      `leg.${name}`,
      legSource,
    );
    const foot: IAutoMovieConstructionView | null = original(
      side.foot.name,
      side.footDefinition,
    );
    const toes: IAutoMovieConstructionNode | null = branches(
      foot,
      side.toes,
      (
        branch: IAutoMovieHumanBodyLane.IToe,
      ): IAutoMovieHumanBodyLane.IToe["toe"] =>
        branch.toe,
    );
    if (leg !== null && root !== null && trunk.trunk !== null) {
      if (legSource.part === null)
        throw new Error("Leg view lost its original");
      // The four cardinal guides include the medial thigh. Read them at
      // the actual trunk pole in the original millimetre frame.
      const cut: ReturnType<typeof humanGlutealCutRecords> =
        humanGlutealCutRecords(
          legSource.part,
          trunk.trunk.stations[0]! / HUMAN_CONSTRUCTION_VIEW_METRES,
          4,
        );
      if (!cut.success) return cut;
      const clearance: number = Math.min(
        ...cut.value.map(({ point }) => name === "left" ? point[1] : -point[1]),
      );
      // ESTIMATE: reserve one full band (two rail chords) between the
      // inner rail and the midline. The gluteal fold crosses this band
      // and must fit within its width as well.
      const cap: number = Math.min(
        side.leg.trunk.cap ?? Infinity,
        clearance / 3,
      );
      if (!(cap > limits.tolerance))
        return humanResultFailure(
          `${leg.name}: the inner rail has no resolvable clearance at the trunk pole`,
          `$input.sides.${name}.leg.trunk`,
          cap,
          "a rail width above the trace tolerance",
          "surface",
        );
      const lower: IAutoMovieConstructionNode =
        foot === null || toes === null
          ? leg
          : humanBodyTreeJoin(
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
      // The inner rail turns around the trunk pole. A long arc chord
      // cuts through the remaining cap even when both ends lie on it.
      // Estimate columns from one rail width of the measured thigh tape
      // per chord, preserving the four quadrants and the leg's source order.
      const columns: number = Math.max(
        limits.count,
        legSource.part.order,
        4 * Math.ceil(side.leg.law("thigh").girth / (4 * cap)),
      );
      root = arcJoin(
        humanBodyTreeJoin(
          root,
          fold(lower, leg.name, trunk.trunk.name, { ...side.leg.trunk, cap }, cap),
          { ...limits, count: columns },
        ),
      );
    }

    // The arm with its hand onto the trunk.
    const placed = side.arm;
    if (!placed.success) return placed;
    const branchSource = side.fingers;
    if (!branchSource.success) return branchSource;
    for (const finger of branchSource.value)
      if (finger.digit.attachment !== undefined)
        handAttachments.push(finger.digit.attachment);
    const arm: IAutoMovieConstructionView | null = original(
      `arm.${name}`,
      placed.value.definition,
    );
    const fingers: IAutoMovieConstructionNode | null = branches(
      arm,
      branchSource.value,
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
      // The shoulder trim turns along the side of the trunk and can double
      // back in arm phase at the axilla on broad chests; trace by arc length
      // while retaining the arm's section order to keep host triangles unfolded.
      root = arcJoin(
        humanBodyTreeJoin(
          root,
          fold(
            fingers,
            arm.name,
            trunk.trunk.name,
            placed.value.trunk,
            placed.value.trunk.radius,
          ),
          { ...limits, count: Math.max(limits.count, arm.order) },
        ),
      );
  }
  for (const mass of trunk.masses) {
    if (root === null) break;
    const fold: IAutoMovieHumanBodyTree.IFold | null =
      humanBodyTreeMassFold(mass, sources, diagnostics);
    if (fold === null) continue;
    root = humanBodyTreeJoin(root, fold, limits);
  }
  const sourceParts: ReadonlyMap<string, IAutoMovieViewPart> =
    humanBodyTreeContext(input.head?.source.sources, sources);
  diagnostics.push(...(input.diagnostics?.slice(preparedDiagnostics) ?? []));
  root = humanBodyTreeSources(root, sourceParts, diagnostics);
  return {
    success: true,
    value: { root, limits, diagnostics, sources, handAttachments, sourceParts },
  };
}

/**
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

interface IDefineBranchesSourceOfResult {
  name: string;
  centres: readonly AutoMovieVector3Tuple[];
}
