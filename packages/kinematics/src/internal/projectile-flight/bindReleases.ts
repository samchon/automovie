import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { FittedReleases } from "./FittedReleases";
import type { IFittedRelease } from "./IFittedRelease";
import type { IRelease } from "./IRelease";
import { looseRelease } from "./looseRelease";

/** Collect every release before resolving aims so no aim can read a stale prop. */
export function bindReleases(
  humans: readonly IHumanAction[],
  reader: Reader,
  fitted?: FittedReleases,
  releaseOnly: boolean = false,
): IAutoMovieResult<{ releases: Map<string, IRelease>; returns: IRelease[] }, IAutoMovieCompilerFinding, null> {
  function holds(grip: Reader.ICustody, side: AutoMovieHumanSide, time: number): boolean {
    if (grip.site === (side === "left" ? "gripLeft" : "gripRight")) return true;
    return reader.contacts.some(({ performer, part, support, kind, start, end }) =>
      performer === grip.carrier && part === `${side}Hand` && kind === "grip" &&
      support.kind === "prop" && support.subject === grip.prop && support.carries !== false &&
      start < time && end === time);
  }
  const releases: Map<string, IRelease> = new Map();
  const returns: IRelease[] = [];
  for (const { row, parts } of humans) for (const [index, part] of parts.entries()) {
    if (part.type !== "custodyLaunch" && part.type !== "custodyLoose") continue;
    if (part.type === "custodyLaunch" && part.props.prop === undefined &&
        !part.props.holding && part.props.aim.type !== "inherit") continue;
    const path: (string | number)[] = [...row.occurrence.path, "parts", index, "props"];
    const time = row.instants.find((item) => item.name === part.props.time)?.filmSecond;
    if (time === undefined || time < row.interval.start)
      return motionFailure("motion.flight", "reference", part.props.time, "a placed release instant",
        "The launch has no played anchor.", [...path, "time"]);
    if (time > row.interval.end || (!releaseOnly && time === reader.interval.end)) continue;
    if (part.type === "custodyLoose") {
      const { prop } = part.props;
      if (releases.has(prop) || reader.custody.some((other) => other.prop === prop && other.interval.end > time))
        return motionFailure("motion.flight", "conflict", prop, "one release followed by uninterrupted flight",
          "Another grip or launch requires an admitted handover.", path);
      const loose = looseRelease(row, part.props, time, reader);
      if (!loose.success) return { ...loose, errors: loose.errors.map((error) => ({
        ...error, segments: [...path, ...error.segments],
      })) };
      releases.set(prop, loose.value);
      continue;
    }
    const { props } = part;
    const { prop, aim, holding, sides, from } = props;
    // An implement stays in the hands and lets the prop on it go.
    const carrier: string = from?.prop ?? row.performer;
    const grips: Reader.ICustody[] = reader.custody.filter((grip) => grip.carrier === carrier &&
      (prop === undefined || grip.prop === prop) && grip.interval.start < time && grip.interval.end === time);
    const selected: Reader.ICustody[] = from ? grips
      : grips.filter((grip) => sides.some((side) => holds(grip, side, time)));
    if (from && (!selected.length || !reader.custody.some((grip) => grip.prop === from.prop &&
        grip.carrier === row.performer && grip.interval.start < time && time <= grip.interval.end)))
      return motionFailure("motion.flight", "reference", prop ?? row.performer, "a prop on an implement in the hand",
        "The left limit does not put the prop on the implement and the implement in the hand.", [...path, "from"]);
    if (!from && prop !== undefined && !holding &&
        (!selected.length || sides.some((side) => !selected.some((grip) => holds(grip, side, time)))))
      return motionFailure("motion.flight", "reference", prop, "a closing grip for each releasing hand",
        "The left limit does not establish the declared hold.", [...path, "sides"]);
    for (const grip of selected) {
      const id: string = grip.prop;
      const swung: IFittedRelease | undefined = props.swing && fitted?.get(part)?.get(id);
      if (props.swing && !swung)
        return motionFailure("motion.flight", "service", id, "a measured release of the swing",
          "The requested swing has no measured release fit.", path);
      const take = props.start === undefined ? undefined : row.instants.find((mark) => mark.name === props.start)?.filmSecond;
      const caught = aim.type === "rebound" ? row.instants.find((mark) => mark.name === aim.time)?.filmSecond : undefined;
      const next = reader.custody.find((other) => other.prop === id && other.interval.end > time);
      if (aim.type === "rebound" && (!next || next.interval.start !== caught || next.carrier !== grip.carrier ||
          next.site !== grip.site || !(caught > time)))
        return motionFailure("motion.flight", "reference", id, "the returning hand registration",
          "A rebound requires the same socket at its named reception.", path);
      if ((releases.has(id) ? take !== grip.interval.start : props.start !== undefined) || (next && !caught))
        return motionFailure("motion.flight", "conflict", id, "one release followed by uninterrupted flight",
          "Another grip or launch requires an admitted handover.", path);
      const frame: ReturnType<Reader["prop"]> = reader.prop(id, { filmSecond: time, side: "left" });
      if (!frame.success) return motionFailure("motion.flight", "reference", id, "a measured left limit of the prop",
        frame.errors[0]!.reason, path);
      // An aimed throw leaves with the velocity of the solved hand. An inherited
      // release and a rebound read that hand themselves.
      const release: IRelease = { row, prop: id, time, frame: frame.value,
        props: swung && aim.type !== "inherit" && aim.type !== "rebound" ? { ...props, aim: { type: "velocity", velocity: swung.velocity },
          attitude: swung.attitude ?? props.attitude } : props };
      if (releases.has(id)) returns.push(release);
      else releases.set(id, release);
    }
  }
  return { success: true, value: { releases, returns } };
}
