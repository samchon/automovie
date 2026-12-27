import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsInfluenceMeasuring,
  type AutoMoviePhysicsInfluencePreparing,
} from "@automovie/physics";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { tellAt } from "../finding-placing/tellAt";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { trackFrames } from "../frame-moving/trackFrames";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { massesOfLinks } from "../mass-leading/massesOfLinks";
import { reachOf } from "../mass-leading/reachOf";
import { linkFrame } from "../staging-reporting/linkFrame";
import { SIZE_WITHOUT_REACH } from "./SIZE_WITHOUT_REACH";
import { influencedBody } from "./influencedBody";
import { readLaws } from "./readLaws";

/**
 * Tell what the declared influences do to some bodies whose movement is finished.
 *
 * A body that no influence reaches costs nothing. A force may be wrong by the share of the weight
 * that moves the balance of the largest body by the tolerance of a place, because an error beside
 * the weight tips a body by that share of its height.
 *
 * What nobody can follow is left out and told, and everything else is measured.
 *
 * @param movement The finished movement, with what ran in it as far as that is known.
 * @param bodies The bodies for which it is asked.
 * @param rootsAt World roots that can also place forces over the same interval.
 * @param interval Seconds. A body counts as long as it exists in them.
 */
export function measureInfluence(
  timed: ITimed,
  { pieces, runs = [] }: Pick<IMovement, "pieces"> & Partial<Pick<IMovement, "runs">>,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
  rootsAt?: Map<number, IRootCurves["place"]>,
): IAutoMovieStagingResult<IMeasured, IMeasured> {
  const { staging, schedule: { seconds } } = timed;
  const { gravity, tolerance: { distance } } = staging.staging;
  const findings: IPasses.IFinding[] = [];
  const tell = (finding: IPasses.IFinding): void => {
    findings.push(finding);
  };
  const heard: ITimed = { ...timed, passes: { ...timed.passes, tell } };
  const living: readonly number[] = bodies.filter(
    (body) => lifeOfFrames(staging, seconds, [linkFrame(body, 0)], interval) !== null,
  );
  const laws: readonly ILaw[] = readLaws({
    timed: heard,
    pieces,
    runs,
    bodies: living,
    owns: () => true,
    interval,
    tells: true,
    tell,
  });

  const known: AutoMoviePhysicsInfluencePreparing.IBody[] = [];
  const roots: IRootCurves[] = [];
  let size: number = 0;
  for (const body of living) {
    if (!laws.some((law) => isReached(law, body))) continue;
    const { id, rig } = staging.bodies[body]!;
    const here: IPasses["tell"] = tellAt({ tell }, ["bodies", body]);
    const track = {
      timed: heard,
      pieces,
      interval: lifeOfFrames(staging, seconds, [linkFrame(body, 0)], interval)!,
      tell: here,
    };
    const before: number = findings.length;
    const root = trackFrames({
      ...track,
      frames: [linkFrame(body, 0)],
      within: null,
      name: `The root of ${id}`,
    });
    root.warnings?.forEach((warning) => here(warning));
    const clean: boolean = before === findings.length;
    const links = trackFrames({
      ...track,
      frames: rig.links.slice(1).map((_, index) => linkFrame(body, 1 + index)),
      within: linkFrame(body, 0),
      name: `A link of ${id}`,
    });
    links.warnings?.forEach((warning) => here(warning));
    if (!root.success || !links.success) {
      for (const failed of [root, links])
        if (!failed.success)
        failed.errors.forEach((
        error,
      ) => here({ ...error, segments: [] }));
      continue;
    }
    known.push(
      influencedBody(
        body,
        rig,
        massesOfLinks(staging, pieces, body, track.interval.start),
        [null, ...links.value],
      ),
    );
    roots.push(root.value[0]!);
    if (clean) rootsAt?.set(body, root.value[0]!.place);
    const reach: number = reachOf(timed.passes, rig);
    if (reach < Infinity) size = Math.max(size, reach);
  }
  if (known.length === 0)
    return answerWith({ applied: [], pushes: [], parted: [], entered: [], assumed: [], borne: [] }, findings);

  const measured: IAutoMovieStagingResult<IMeasured, IMeasured> = AutoMoviePhysicsInfluenceMeasuring.measure(
    {
      bodies: known,
      roots,
      laws,
      gravity,
      interval,
      tolerance: distance / (size === 0 ? SIZE_WITHOUT_REACH : size),
    },
  );
  const statements: ReadonlySet<number> = new Set(
    laws.map(({ statement }) => statement),
  );
  // Physics tells what is wrong in words. One statement or one body alone is its place.
  for (const finding of findingsOf(measured)) {
    const plain: IPasses.IFinding = { ...finding, segments: [] };
    if (statements.size === 1)
      tell(placeFinding(staging, laws[0]!.statement, plain));
    else tell({ ...plain, segments: known.length === 1 ? ["bodies", known[0]!.body] : ["bodies"] });
  }
  return answerWith(measured.value, findings);
}
type IMeasured = AutoMoviePhysicsInfluenceMeasuring.IMeasured;

type ILaw = AutoMoviePhysicsInfluencePreparing.ILaw;

/**
 * Whether an influence acts on a body, by one of its frames or as a whole. A frame that only gives axes comes
 * with its curves, so no link of a body stands in one.
 */
function isReached(law: ILaw, body: number): boolean {
  if (law.type === "field" || law.type === "fluid")
    return law.on.includes(body);
  const isOn = (frame: AutoMoviePhysicsInfluencePreparing.IFrame): boolean =>
    frame.type === "made"
      ? frame.members.some((member) => isOn(member.frame))
      : frame.type === "link" && frame.body === body;
  return (law.type === "tie" ? [law.a, ...law.over, law.b] : [law.at]).some(
    isOn,
  );
}
