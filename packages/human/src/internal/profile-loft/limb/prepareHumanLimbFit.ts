import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanLimb } from "./fitHumanLimb";
import { frameHumanLimb } from "./frameHumanLimb";
import { guardHumanLimbFrame } from "./guardHumanLimbFrame";
import { guideHumanTrunk } from "./guideHumanTrunk";
import type { layHumanBack } from "./layHumanBack";
import { levelHumanSections } from "./levelHumanSections";
import { measureHumanLimb } from "./measureHumanLimb";
import { raiseHumanBust } from "./raiseHumanBust";
import { turnHumanLimbSections } from "./turnHumanLimbSections";

/**
 * Fit the sections once and place the fitted skin on any of this limb's joint paths.
 *
 * @param first The first station to fit. The skin then runs out straight there, so between the next
 *   stations it comes near that of the whole limb without being the same.
 * @param earlier Where the fit of nearly the same whole limb came to rest.
 */
export function prepareHumanLimbFit(
  form: IHumanLimbForm, body: Partial<IHumanGirths>, miss?: HumanGirthMiss, first: number = 0, earlier?: IHumanLimbRest,
  back?: layHumanBack.IArc,
): (
  joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple, line?: AutoMovieVector3Tuple, guard?: boolean,
) => IHumanLimbTube {
  const posed: IHumanLimbForm = poseTrunkSpine(form, body);
  const measures: IHumanLimbMeasures = measureHumanLimb(posed, body);
  const fitted: IHumanLimbSkin = first
    ? fitFrom(posed, measures, first, miss, earlier)
    : fitHumanLimb(posed, measures, miss, earlier);
  const { reach, stations }: IHumanLimbForm = posed;
  const seat: number = reach.seat ?? reach.band?.to ?? reach.root;
  const nearest: number = stations.reduce(
    (best: number, { place }: IHumanLimbForm.IStation, i: number): number =>
      Math.abs(place - seat) < Math.abs(stations[best]!.place - seat) ? i : best,
    0,
  );
  const tipNearest: number | null = reach.tip === undefined
    ? null
    : stations.reduce(
        (best: number, { place }: IHumanLimbForm.IStation, i: number): number =>
          Math.abs(place - reach.tip!) < Math.abs(stations[best]!.place - reach.tip!)
            ? i
            : best,
        0,
      );
  return (
    joints: readonly AutoMovieVector3Tuple[],
    front: AutoMovieVector3Tuple,
    line?: AutoMovieVector3Tuple,
    guard: boolean = false,
  ): IHumanLimbTube => {
    const raw: ReturnType<typeof frameHumanLimb> = frameHumanLimb(
      joints,
      front,
    );
    // Level sections never meet in a bend.
    const across: (place: number) => IHumanRigFrame = posed.reach.upright
      ? standSections(joints, front, raw)
      : guard
        ? guardHumanLimbFrame(joints, front, raw, fitted, posed.reach)
        : raw;
    const straight: (place: number) => IHumanRigFrame = posed.reach.level
      ? levelHumanSections(across, posed.reach.level)
      : across;
    const frame: (place: number) => IHumanRigFrame = posed.reach.lean && line
      ? turnHumanLimbSections(straight, posed.reach.lean, line)
      : straight;
    const ahead: typeof raw.ahead = frame === raw
      ? raw.ahead
      : (point: AutoMovieVector3Tuple, place: number): number => {
          const { origin, along }: IHumanRigFrame = frame(place);
          return V.dot(along, V.sub(point, origin));
        };
    // Cache the last section's frame so guideHumanTrunk and every direction of a ring share one frame read per place.
    let cachedFramePlace: number | undefined;
    let cachedFrame: IHumanRigFrame | undefined;
    const readFrame = (place: number): IHumanRigFrame => {
      if (!Object.is(place, cachedFramePlace)) {
        cachedFramePlace = place;
        cachedFrame = frame(place);
      }
      return cachedFrame!;
    };
    const skin = posed.hip && reach.tip !== undefined
      ? guideHumanTrunk(
          fitted,
          posed,
          Object.assign(readFrame, {
            ahead: (point: AutoMovieVector3Tuple, place: number): number =>
              Object.is(place, cachedFramePlace)
                ? V.dot(cachedFrame!.along, V.sub(point, cachedFrame!.origin))
                : ahead(point, place),
          }),
          first,
          !!measures.breast,
          body,
          back,
        )
      : fitted;
    // The false-position bracket always starts at the two end planes.
    // Tubes drawn without any inverse lookup need neither plane.
    let firstPlane: IHumanRigFrame | undefined;
    let lastPlane: IHumanRigFrame | undefined;
    let cachedMiddlePlace: number | undefined;
    let cachedMiddle: readonly [number, number] = [0, 0];
    const readMiddle = (place: number): readonly [number, number] => {
      if (!Object.is(place, cachedMiddlePlace)) {
        cachedMiddlePlace = place;
        cachedMiddle = skin.middle(place);
      }
      return cachedMiddle;
    };
    const { mound } = skin;
    return {
      reach, frame: readFrame, girdle: measures.girths[nearest]! / (2 * Math.PI),
      ...(tipNearest !== null && { tipGirdle: measures.girths[tipNearest]! / (2 * Math.PI) }),
      ...(skin.ribs && { ribs: skin.ribs }),
      ...(mound && { bust: (place: number, direction: number) => raiseHumanBust(0, mound, direction, place - mound.place) }),
      ...(fitted.rest && { rest: fitted.rest }),
      at: (place: number, direction: number): AutoMovieVector3Tuple => {
        const { origin, side, front: before }: IHumanRigFrame = readFrame(place);
        const [x, y]: readonly [number, number] = readMiddle(place);
        const radius: number = skin.radius(place, direction);
        const turn: number = direction * Math.PI / 180;
        return V.combine([
          [1, origin],
          [x + radius * AutoMovieGeometryMath.cos(turn), side],
          [y + radius * AutoMovieGeometryMath.sin(turn), before],
        ]);
      },
      placeOf: (point: AutoMovieVector3Tuple): number | null => {
        // The way ahead of the section falls from one end to the other. The false position keeps the root between two places.
        let [low, high]: [number, number] = [reach.from, reach.to];
        firstPlane ??= frame(low);
        lastPlane ??= frame(high);
        let below: number = V.dot(firstPlane.along, V.sub(point, firstPlane.origin));
        let above: number = V.dot(lastPlane.along, V.sub(point, lastPlane.origin));
        if (below < 0 || above > 0) return null;
        let held: number = 0;
        for (
          let round: number = 0;
          round < ROUNDS && high - low > EXACT;
          ++round
        ) {
          const place: number = low + (high - low) * below / (below - above || 1);
          const now: number = ahead(point, place);
          if (Math.abs(now) < ON) return place;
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
      bearing: (
        point: AutoMovieVector3Tuple,
        place: number,
      ): ReturnType<IHumanLimbTube["bearing"]> => {
        const { origin, side, front: before }: IHumanRigFrame = readFrame(place);
        const off: AutoMovieVector3Tuple = V.sub(point, origin);
        const [x, y]: [number, number] = [V.dot(off, side), V.dot(off, before)];
        const length: number = AutoMovieGeometryMath.hypot(x, y) || 1;
        return {
          direction: AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI,
          out: V.combine([[x / length, side], [y / length, before]]),
        };
      },
      over: (point, place, contact): number => {
        const { origin, side, front: before }: IHumanRigFrame = readFrame(place);
        const off: AutoMovieVector3Tuple = V.sub(point, origin);
        const [mx, my]: readonly [number, number] = readMiddle(place);
        const [x, y]: [number, number] = [V.dot(off, side) - mx, V.dot(off, before) - my];
        const length = AutoMovieGeometryMath.hypot(x, y);
        const radius = skin.radius(place, AutoMovieGeometryMath.atan2(y, x) * 180 / Math.PI);
        if (contact) contact(
          V.combine([
            [1, origin],
            [mx + (length ? radius * x / length : radius), side],
            [my + (length ? radius * y / length : 0), before],
          ]),
          V.combine([[1, origin], [mx, side], [my, before]]),
        );
        return length - radius;
      },
    };
  };
}
/** A place is found to this share of a bone, below a micrometre of skin. */
const EXACT: number = 1e-6;
/** Way from the plane of a section, in millimetres, at which a point lies on it: a hundredth of what two tapes may differ by. */
const ON: number = 1e-4;
const ROUNDS: number = 40;
/**
 * Baseline lumbar lordosis and thoracic kyphosis angles (degrees) of the trunk form.
 * @reference Vialle et al. (2005), "Radiographic Analysis of the Sagittal Alignment and Balance of the Spine in Asymptomatic Subjects", JBJS Am 87(2):260-267.
 */
const LORDOTIC_REF: number = 44;

const KYPHOTIC_REF: number = 50.1;

/** Scale sagittal midline offsets of a trunk form smoothly from the person's lumbar lordosis and thoracic kyphosis angles. */
function poseTrunkSpine(
  form: IHumanLimbForm,
  body: Partial<IHumanGirths>,
): IHumanLimbForm {
  if (!form.hip || (body.lordoticAngle === undefined && body.kyphoticAngle === undefined)) return form;
  // ESTIMATE: keep the original positive scale limits on each arc so
  // extreme angles neither reverse the offset nor move it by half its
  // depth. The radiographic reference angles do not prescribe the limits.
  const lumbar: number = body.lordoticAngle !== undefined
    ? Math.min(1.35, Math.max(0.55, body.lordoticAngle / LORDOTIC_REF))
    : 1;
  const thoracic: number = body.kyphoticAngle !== undefined
    ? Math.min(1.45, Math.max(0.65, body.kyphoticAngle / KYPHOTIC_REF))
    : 1;
  if (lumbar === 1 && thoracic === 1) return form;
  // The pelvis stays fixed at the seat. The lumbar arc takes its full
  // offset from the high hip to the waist, then meets the thoracic arc
  // at the chest. The latter runs to the notch and releases by the next
  // complete section, independently of inserted single-median controls.
  const { seat, highHip, waist } = form.hip;
  const chest = form.stations.find((s) => s.section === "chest")?.place;
  const notch = form.stations.find((s) => s.level === "suprasternale")?.place;
  if (chest === undefined || notch === undefined ||
    !(seat < highHip && highHip < waist && waist < chest && chest < notch)) return form;
  const end = form.stations.find((s) => !s.alone && s.place > notch)?.place;
  if (end === undefined) return form;
  return {
    ...form,
    stations: form.stations.map(
      (station: IHumanLimbForm.IStation): IHumanLimbForm.IStation => {
        const { place, front }: IHumanLimbForm.IStation = station;
        if (place <= seat || place >= end || front === 0) return station;
        const scale: number = place < highHip
          ? 1 + (lumbar - 1) * U.smoothstepBetween(seat, highHip, place)
          : place <= waist
            ? lumbar
            : place < chest
              ? lumbar + (thoracic - lumbar) * U.smoothstepBetween(waist, chest, place)
              : place <= notch
                ? thoracic
                : thoracic + (1 - thoracic) * U.smoothstepBetween(notch, end, place);
        return scale === 1 ? station : { ...station, front: front * scale };
      },
    ),
  };
}

/** Lay the sections of a limb level on its middle line. */
function standSections(
  joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple, frame: (
    place: number,
  ) => IHumanRigFrame,
): (place: number) => IHumanRigFrame {
  const along: AutoMovieVector3Tuple = [
    0,
    joints.at(-1)![1] < joints[0]![1] ? -1 : 1,
    0,
  ];
  const ahead: AutoMovieVector3Tuple = V.unit([front[0], 0, front[2]])!;
  const side: AutoMovieVector3Tuple = V.cross(along, ahead);
  return (place) => ({
    origin: frame(place).origin,
    along,
    front: ahead,
    side,
  });
}

/** Leave out the stations before one, with their sizes. The swellings keep those of the whole limb. */
function fitFrom(
  form: IHumanLimbForm, { girths, owns = {}, sections = {}, chest, breast, swellings }: IHumanLimbMeasures, first: number, miss?: HumanGirthMiss,
  earlier?: IHumanLimbRest,
): IHumanLimbSkin {
  const later = <Size>(
    sizes: Readonly<Record<number, Size>>,
  ): Record<number, Size> => Object.fromEntries(
    Object.entries(sizes).flatMap(([i, size]) => (Number(i) < first
      ? []
      : [[Number(i) - first, size]])),
  );
  const stations: readonly IHumanLimbForm.IStation[] = form.stations.slice(
    first,
  );
  const bust: boolean = form.breast !== undefined &&
    form.breast.place >= stations[0]!.place;
  // Only the first station of the whole limb is its greatest section.
  return fitHumanLimb(
    {
      ...form,
      stations,
      reach: { ...form.reach, even: undefined },
      ...(!bust && { breast: undefined }),
    },
    {
      girths: girths.slice(first),
      owns: later(owns),
      sections: later(sections),
      swellings,
      ...(bust && chest && { chest }),
      ...(bust && breast && { breast }),
    },
    miss,
    earlier,
  );
}
