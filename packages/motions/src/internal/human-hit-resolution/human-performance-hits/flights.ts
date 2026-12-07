import type {
  AutoMovieHumanoidRegion,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropOutcome,
} from "@automovie/interface";

import { prepareFlights } from "../../human-performance-reading/human-prop-flight/prepareFlights";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IPropFlights } from "./IPropFlights";
import type { ITargetReaders } from "./ITargetReaders";

/**
 * Each recorded impact, with the departure from the following leg if one
 * exists.
 */
export function flights(
  self: IHumanPerformanceState,
  targets: ITargetReaders,
  collected?: readonly IPropFlights[],
): IAutoMovieInteractionEvent[] {
  const sources: readonly IPropFlights[] =
    collected ??
    self.props.map(
      ({ prop }): IPropFlights => ({
        prop,
        flown: prepareFlights(self, prop.subject)(),
      }),
    );
  const out: IAutoMovieInteractionEvent[] = [];
  for (const { prop, flown } of sources) {
    const occurrences: Map<string, number> = new Map();
    for (const f of flown) {
      let contact: IAutoMovieMotionHumanPropFlight.IContact | undefined =
        f.contact;
      let time: number = f.end;
      const base: string = `flight:${f.prop}:${f.launch.toFixed(6)}`;
      const occurrence: number = occurrences.get(base) ?? 0;
      occurrences.set(base, occurrence + 1);
      const id: string =
        occurrence === 0 ? base : `${base}:launch:${occurrence}`;
      for (let index: number = 0; contact !== undefined; ++index) {
        const next: IAutoMovieMotionHumanPropOutcome.ILeg | undefined =
          f.legs?.[index];
        const struck: IAutoMovieMotionHumanPropFlight.IStruck =
          contact.struck;
        const region: AutoMovieHumanoidRegion | undefined =
          struck.kind === "person"
            ? targets.region(struck.subject, time, contact.point)
            : undefined;
        out.push({
          id: index === 0 ? id : `${id}:${index}`,
          kind: struck.kind === "ground" ? "contact" : "hit",
          source: "collisionSolver",
          time,
          actor: f.source.subject,
          target: struck.kind === "ground" ? null : struck.subject,
          object: f.prop,
          point: contact.point,
          actionIndex: f.source.entry,
          reaction: null,
          ...(struck.kind === "person" ? { bone: struck.bone } : {}),
          ...(region === undefined ? {} : { region }),
          velocity: contact.velocity,
          normal: contact.normal,
          ...(prop.body === undefined ? {} : { mass: prop.body.mass }),
          outcome: contact.outcome,
          exit:
            next === undefined
              ? { x: 0, y: 0, z: 0 }
              : next.at(next.start).velocity,
        });

        // The outgoing leg's end carries the next impact on the launch clock.
        if (next === undefined) break;
        contact = next.contact;
        time = f.launch + next.end;
      }
    }
  }
  return out;
}
