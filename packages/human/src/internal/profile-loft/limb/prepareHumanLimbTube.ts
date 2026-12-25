import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanLimb } from "./fitHumanLimb";
import { frameHumanLimb } from "./frameHumanLimb";
import { guardHumanLimbFrame } from "./guardHumanLimbFrame";
import { measureHumanLimb } from "./measureHumanLimb";
import { turnHumanLimbSections } from "./turnHumanLimbSections";

/** A place is found to this share of a bone, which is far below a micrometre of skin. */
const EXACT: number = 1e-7;
const ROUNDS: number = 40;

/**
 * Lay the skin of a form round one person's bones, with the person's girths.
 *
 * @param joints Joints of the trunk or the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @param miss Told of each girth that the skin does not reach.
 * @param line Way across the limb onto which a form with a lean turns its sections.
 */
export function prepareHumanLimbTube(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
  body: IHumanGirths, miss?: HumanGirthMiss, line?: AutoMovieVector3Tuple, guard: boolean = false,
): IHumanLimbTube {
  const raw: (place: number) => IHumanRigFrame = frameHumanLimb(joints, front);
  const measures: IHumanLimbMeasures = measureHumanLimb(form, body);
  const skin: IHumanLimbSkin = fitHumanLimb(form, measures, miss);
  const straight: typeof raw = guard ? guardHumanLimbFrame(joints, front, raw, skin, form.reach) : raw;
  const frame: typeof straight = form.reach.lean && line ? turnHumanLimbSections(straight, form.reach.lean, line) : straight;
  const { reach, stations } = form;
  const seat: number = reach.seat ?? reach.band?.to ?? reach.root;
  const nearest: number = stations.reduce((best, { place }, i) =>
    Math.abs(place - seat) < Math.abs(stations[best]!.place - seat) ? i : best, 0);
  const ahead = (point: AutoMovieVector3Tuple, place: number): number => {
    const { origin, along } = frame(place);
    return V.dot(along, V.sub(point, origin));
  };
  return {
    reach, frame, girdle: measures.girths[nearest]! / (2 * Math.PI),
    at: (place, direction) => {
      const { origin, side, front: before } = frame(place);
      const [x, y] = skin.middle(place);
      const radius: number = skin.radius(place, direction);
      const turn: number = direction * Math.PI / 180;
      return V.combine([
        [1, origin],
        [x + radius * AutoMovieGeometryMath.cos(turn), side],
        [y + radius * AutoMovieGeometryMath.sin(turn), before],
      ]);
    },
    placeOf: (point) => {
      // The way ahead of the section falls from one end to the other. The false position keeps the root between two places.
      let [low, high]: [number, number] = [reach.from, reach.to];
      let [below, above]: [number, number] = [ahead(point, low), ahead(point, high)];
      if (below < 0 || above > 0) return null;
      let held: number = 0;
      for (let round: number = 0; round < ROUNDS && high - low > EXACT; ++round) {
        const place: number = low + (high - low) * below / (below - above || 1);
        const now: number = ahead(point, place);
        if (Math.abs(now) < 1e-6) return place;
        if (now > 0) {
          [low, below] = [place, now];
          if (held > 0) above /= 2;
          held = 1;
        } else {
          [high, above] = [place, now];
          if (held < 0) below /= 2;
          held = -1;
        }
      }
      return (low + high) / 2;
    },
    bearing: (point, place) => {
      const { origin, side, front: before } = frame(place);
      const off: AutoMovieVector3Tuple = V.sub(point, origin);
      const [x, y]: [number, number] = [V.dot(off, side), V.dot(off, before)];
      const length: number = AutoMovieGeometryMath.hypot(x, y) || 1;
      return {
        direction: AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI,
        out: V.combine([[x / length, side], [y / length, before]]),
      };
    },
    over: (point, place) => {
      const { origin, side, front: before } = frame(place);
      const off: AutoMovieVector3Tuple = V.sub(point, origin);
      const [mx, my] = skin.middle(place);
      const [x, y]: [number, number] = [V.dot(off, side) - mx, V.dot(off, before) - my];
      return AutoMovieGeometryMath.hypot(x, y) - skin.radius(place, AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI);
    },
  };
}
