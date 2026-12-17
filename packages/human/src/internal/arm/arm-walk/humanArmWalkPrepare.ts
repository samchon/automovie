import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmBreadth,
  IAutoMovieHumanArmFrame,
  IAutoMovieHumanArmHandControls,
  IAutoMovieHumanArmJointWindows,
  IAutoMovieHumanArmWalk,
  IAutoMovieHumanSectionSite,
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSiteControls,
  IAutoMovieHumanWalkPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanSiteControlsPrepare } from "../../calibration/site-controls/humanSiteControlsPrepare";
import { humanResultReason } from "../../result/humanResultReason";
import { humanArmBreadthFit } from "../arm-breadth/humanArmBreadthFit";
import { humanArmFrameCreate } from "../arm-frame/humanArmFrameCreate";
import { humanArmHandControlsCreate } from "../arm-hand-controls/humanArmHandControlsCreate";
import { humanArmInterimEllipseDepth } from "../arm-interim/humanArmInterimEllipseDepth";
import { HUMAN_ARM_WALK_ORDER } from "./HUMAN_ARM_WALK_ORDER";

/**
 * Prepare the common scalar/frame laws before either adjoining original is
 * published.
 *
 * @param name The chain's name, `arm.left` or `arm.right`.
 * @param bones The side's arm bones.
 * @param knuckle The third metacarpal's head, the palm's last centre.
 * @param reach The palm's distal cap reach past the final centre, half its
 *   anatomical palmar/dorsal depth rather than its radial breadth, mm.
 * @param sites The sites by rising place, the first standing nearest the
 *   shoulder (its box also fills the run inside the girdle).
 * @param joints The elbow's and the wrist's depths, mm, their turns' lengths.
 * @param gap Widest spacing between layers, mm.
 * @param crease Independent public palm-crease locus, when supplied.
 * @param radial Signed hand-across direction at MCP3; its endpoint
 *   normal-plane projection defines the C2 WJC-to-MCP3 roll, held relative to
 *   the base RMF afterward. Omission retains the base frame throughout.
 * @param measuring Production bideltoid and independently placed GH. The
 *   fixed upper segment is carried rigidly to arms-down; the proximal pole
 *   through the humeral midpoint defines this model's deltoid region. A
 *   standalone limb without torso inputs omits this width solve.
 * @param connection Shared frame and distal hand controls.
 * @param inferDepth Whether proximal depths are inferred from the tapes.
 * @returns The same normalized scalar/section/frame controls consumed
 *   directly by arm publication and hand attachments.
 */
export function humanArmWalkPrepare(
  name: string,
  bones: Pick<IAutoMovieHumanArmBones.IBones, "shoulder" | "elbow" | "wrist">,
  knuckle: AutoMovieVector3Tuple,
  reach: number,
  sites: IAutoMovieHumanArmWalk.ISiteLaw[],
  joints: IAutoMovieHumanArmJointWindows,
  gap: number,
  crease?: AutoMovieVector3Tuple,
  radial?: AutoMovieVector3Tuple,
  measuring?: IAutoMovieHumanArmWalk.IMeasuring,
  connection?: IAutoMovieHumanArmWalk.IShared,
  inferDepth: boolean = false,
): IAutoMovieHumanArmWalk.IPrepared {
  // A shared frame is one its owner already created successfully.
  const arranged: IAutoMovieResult<IAutoMovieHumanArmFrame.IOutput, IAutoMovieGeometryError, null> =
    connection !== undefined
      ? { success: true, value: connection.frame }
      : humanArmFrameCreate({
          name,
          bones,
          knuckle,
          reach,
          sites,
          joints,
          gap,
          crease,
          radial,
          order: HUMAN_ARM_WALK_ORDER,
        });
  function fail(detail: string): IAutoMovieHumanArmWalk.IPrepared {
    return {
      controls: null,
      diagnostics: [
        {
          producer: `view.${name}`,
          level: 2,
          contract: "shoulder source",
          detail,
        },
      ],
    };
  }
  if (!arranged.success) return fail(humanResultReason(arranged));
  const arrangement: IAutoMovieHumanArmFrame.IOutput = arranged.value;
  const source: IAutoMovieHumanWalkPart.ISource = arrangement.source;
  const run: number = arrangement.run;
  const d: number = arrangement.humerus;
  const handControls: IAutoMovieHumanArmHandControls.IOutput | undefined =
    connection?.hand ??
    (source.input.sites.some(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "forearm",
    ) &&
    source.input.sites.some(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "wrist",
    )
      ? humanArmHandControlsCreate(arrangement)
      : undefined);
  if (handControls?.hand.controls === null) return handControls.hand;
  // A natural quintic can dip below zero between two nearly equal, positive
  // deltoid and biceps shoulders. Bound its Bezier controls before lofting.
  // Strictly interior knot values keep the entire span inside (0, 1), while
  // the tape solves and the shared hand jets stay fixed.
  const connected: IAutoMovieHumanSectionSource = {
    ...(handControls?.connect(source.input) ?? source.input),
    fullnessRange: { minimum: 0, maximum: 1 },
  };

  /**
   * Original callers lacking a hand chart retain their direct whole-source
   * controls.
   */
  function shared(
    input: IAutoMovieHumanSectionSource,
  ): IAutoMovieHumanArmWalk.IPrepared {
    const prepared: IAutoMovieHumanSiteControls.IOutput =
      humanSiteControlsPrepare(input);
    if (prepared.controls === null)
      return { controls: null, diagnostics: prepared.diagnostics };
    const original: IAutoMovieHumanSiteControls.IControls = prepared.controls;
    const wrist: IAutoMovieHumanSectionSite | undefined = input.sites.find(
      (site: IAutoMovieHumanSectionSite): boolean => site.site === "wrist",
    );
    const hand: IAutoMovieHumanArmWalk.IHandChart | null =
      wrist === undefined
        ? null
        : {
            domain: [wrist.station, original.scalars.stations.at(-1)!],
            stations: [
              wrist.station,
              ...original.scalars.stations.filter(
                (station: number): boolean => station > wrist.station,
              ),
            ],
          };
    return {
      controls: { ...original, hand },
      diagnostics: prepared.diagnostics,
    };
  }
  const prepareInput: (
    input: IAutoMovieHumanSectionSource,
  ) => IAutoMovieHumanArmWalk.IPrepared = handControls?.prepare ?? shared;
  if (measuring === undefined) return prepareInput(connected);
  const end: number = source.station(
    0,
    (run + measuring.humerus / 2) / (run + d),
  );
  if (end > source.runs[0]!.end)
    return fail(
      "The selected deltoid measuring domain enters the elbow turn",
    );
  const normalized: IAutoMovieResult<IAutoMovieHumanArmBreadth.IResult, IAutoMovieGeometryError, null> =
    humanArmBreadthFit(
      connected,
      name.endsWith("left") ? "left" : "right",
      [0, end],
      measuring.breadth,
      measuring.lateral,
    );
  if (!normalized.success) return fail(humanResultReason(normalized));
  const fitted = normalized.value.input;
  if (!inferDepth) return prepareInput(fitted);
  // A closed curve through all four calipers is at least as long as
  // their polygon, hence at least twice the diagonal of its bounding
  // box. The measured width overrides only an inferred proximal depth.
  // Keep the front/back split and let the native curve close the tape.
  for (const site of fitted.sites) {
    if ((site.site !== "deltoid" && site.site !== "biceps") ||
        site.fullness.type !== "girth") continue;
    const [front, left, back, right] = site.edges;
    const width: number = left - right;
    const girth: number = site.fullness.girth;
    if (girth > 2 * Math.hypot(width, front - back)) continue;
    if (girth <= 2 * width)
      return fail("Upper arm tape cannot span its measured breadth");
    const scale: number = humanArmInterimEllipseDepth(width, girth) /
      (front -
      back);
    site.edges = [front * scale, left, back * scale, right];
  }
  return prepareInput(fitted);
}
