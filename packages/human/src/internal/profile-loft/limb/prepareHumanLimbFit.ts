import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbAngles } from "./IHumanLimbAngles";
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
import { turnHumanSection } from "./turnHumanSection";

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
  angles?: IHumanLimbAngles,
): (
  joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple, line?: AutoMovieVector3Tuple, guard?: boolean,
) => IHumanLimbTube {
  const posed: IHumanLimbForm = poseTrunkSpine(form, body);
  const measures: IHumanLimbMeasures = measureHumanLimb(posed, body);
  const fitted: IHumanLimbSkin = first
    ? fitFrom(posed, measures, first, miss, earlier, angles)
    : fitHumanLimb(posed, measures, miss, earlier, angles);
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
    const turned = posed.reach.lean && line
      ? turnHumanLimbSections(
          straight,
          posed.reach.lean,
          line,
          straight === raw && joints.length === 2 ? [joints[0]!, joints[1]!] : undefined,
        )
      : undefined;
    const frame = turned ?? straight;
    // Above the level-to-bone transition the raw normal is exact. A
    // guarded bend still needs the posed plane.
    const unturned = across === raw && frame === straight ? posed.reach.level : undefined;
    const ahead: typeof raw.ahead = turned?.ahead ?? (frame === raw
      ? raw.ahead
      : (point, place, contact) => {
          if (unturned && place >= unturned.turned) return raw.ahead(point, place, contact);
          const section = frame(place);
          const { origin, along } = section;
          const distance = along[0] * (point[0] - origin[0]) +
            along[1] * (point[1] - origin[1]) +
            along[2] * (point[2] - origin[2]);
          if (contact && Math.abs(distance) < contact.tolerance) contact.keep(place, section);
          return distance;
        });
    // A section stays private through inverse lookup, skin and gap reads.
    // Once a frame leaves the tube its axes must survive later station changes.
    const into = turned?.into ?? (frame === raw ? raw.into : undefined);
    let privateFrame: IHumanRigFrame | undefined;
    const destination = (): IHumanRigFrame => {
      privateFrame ??= {
        origin: [0, 0, 0], along: [0, 0, 0], front: [0, 0, 0], side: [0, 0, 0],
      };
      return privateFrame;
    };
    let cachedFramePlace: number | undefined;
    let cachedFrame: IHumanRigFrame | undefined;
    const readFrame = (place: number): IHumanRigFrame => {
      if (!Object.is(place, cachedFramePlace)) {
        cachedFramePlace = place;
        cachedFrame = into ? into(place, destination()) : frame(place);
      }
      return cachedFrame!;
    };
    const exposeFrame = (place: number): IHumanRigFrame => {
      const section = readFrame(place);
      if (section === privateFrame) privateFrame = undefined;
      return section;
    };
    // The converged plane is also the one used by the next contact
    // distance. Keep the actual posed frame, including the forefoot turn.
    const contactSection = {
      tolerance: ON,
      ...(into && { destination }),
      keep(place: number, section: IHumanRigFrame): void {
        cachedFramePlace = place;
        cachedFrame = section;
      },
    };
    const skin = posed.hip && reach.tip !== undefined
      ? guideHumanTrunk(
          fitted,
          posed,
          Object.assign(exposeFrame, {
            ahead: (point: AutoMovieVector3Tuple, place: number): number =>
              Object.is(place, cachedFramePlace)
                ? AutoMovieGeometrySolidVector.dot(cachedFrame!.along, AutoMovieGeometrySolidVector.sub(point, cachedFrame!.origin))
                : ahead(point, place),
          }),
          first,
          !!measures.breast,
          body,
          back,
        )
      : fitted;
    // Precompute closed-form bone data for O(1) straight-segment `placeOf` and tight bent-joint brackets.
    const rawStraight: boolean = frame === raw && joints.length === 2;
    const j0: AutoMovieVector3Tuple = joints[0]!;
    const j1: AutoMovieVector3Tuple = joints[1]!;
    const boneDx: number = j1[0] - j0[0];
    const boneDy: number = j1[1] - j0[1];
    const boneDz: number = j1[2] - j0[2];
    const boneLenSq: number = boneDx * boneDx + boneDy * boneDy + boneDz * boneDz;
    // For multi-bone raw frames, precompute exact breakpoint places `[from, 0.5, 1.5, ..., to]`
    // so `placeOf` narrows straight to a single 1-bone interval (and solves straight end spans in O(1)).
    const rawKnots: number[] | undefined = frame === raw && joints.length > 2
      ? (() => {
          const ks: number[] = [reach.from];
          for (let j: number = 1; j < joints.length - 1; ++j) {
            const k0: number = j - 0.5;
            const k1: number = j + 0.5;
            if (k0 > ks[ks.length - 1]! && k0 < reach.to) ks.push(k0);
            if (k1 > ks[ks.length - 1]! && k1 < reach.to) ks.push(k1);
          }
          if (reach.to > ks[ks.length - 1]!) ks.push(reach.to);
          return ks;
        })()
      : undefined;
    const rawKnotPlanes: IHumanRigFrame[] | undefined = rawKnots
      ? rawKnots.map((k) => raw(k))
      : undefined;
    // The false-position bracket always starts at the two end planes.
    // Tubes drawn without any inverse lookup need neither plane.
    let firstPlane: IHumanRigFrame | undefined;
    let lastPlane: IHumanRigFrame | undefined;
    let cachedMiddlePlace: number | undefined;
    const pair: [number, number] = [0, 0];
    let cachedMiddle: readonly [number, number] = pair;
    const readMiddle = (place: number): readonly [number, number] => {
      if (!Object.is(place, cachedMiddlePlace)) {
        cachedMiddlePlace = place;
        if (skin.middle.into) skin.middle.into(place, pair);
        else cachedMiddle = skin.middle(place);
      }
      return cachedMiddle;
    };
    // A centreline in one sagittal plane has no lateral component in
    // its section normals, even through a level transition. Two points
    // at the same height and depth then have the same plane equation.
    // A strictly rising line also rules out a half-turn about a free axis.
    const sagittal = unturned && joints.every((joint, i) =>
      joint[0] === j0[0] && (!i || joint[1] > joints[i - 1]![1]),
    );
    let planeHeight: number | undefined;
    let planeDepth: number | undefined;
    let planePlace: number | undefined;
    const { mound } = skin;
    const position = (
      { origin, side, front }: IHumanRigFrame, x: number, y: number,
    ): AutoMovieVector3Tuple => [
      origin[0] + x * side[0] + y * front[0],
      origin[1] + x * side[1] + y * front[1],
      origin[2] + x * side[2] + y * front[2],
    ];
    const tube: IHumanLimbTube = {
      reach, frame: exposeFrame, girdle: measures.girths[nearest]! / (2 * Math.PI),
      ...(tipNearest !== null && { tipGirdle: measures.girths[tipNearest]! / (2 * Math.PI) }),
      ...(skin.ribs && { ribs: skin.ribs }),
      ...(mound && { mound, bust: (place: number, direction: number) => raiseHumanBust(0, mound, direction, place - mound.place) }),
      ...(fitted.rest && { rest: fitted.rest }),
      at: (place: number, direction: number): AutoMovieVector3Tuple => {
        const section = readFrame(place);
        const middle = readMiddle(place);
        const radius: number = skin.radius(place, direction);
        const { cos: cosT, sin: sinT } = turnHumanSection(direction);
        const cx: number = middle[0] + radius * cosT;
        const cy: number = middle[1] + radius * sinT;
        return position(section, cx, cy);
      },
      placeOf: (point: AutoMovieVector3Tuple): number | null => {
        const px: number = point[0];
        const py: number = point[1];
        const pz: number = point[2];
        if (sagittal && Number.isFinite(px) && Object.is(py, planeHeight) && Object.is(pz, planeDepth))
          return planePlace!;
        if (rawStraight) {
          const place: number = ((px - j0[0]) * boneDx + (py - j0[1]) * boneDy + (pz - j0[2]) * boneDz) / boneLenSq;
          return place < reach.from || place > reach.to ? null : place;
        }
        // The way ahead of the section falls from one end to the other. The false position keeps the root between two places.
        let low: number = reach.from;
        let high: number = reach.to;
        let below: number;
        let above: number;
        if (rawKnots && rawKnotPlanes) {
          const lastIdx: number = rawKnotPlanes.length - 1;
          const f0 = rawKnotPlanes[0]!.origin;
          const fa = rawKnotPlanes[0]!.along;
          below = fa[0] * (px - f0[0]) + fa[1] * (py - f0[1]) + fa[2] * (pz - f0[2]);
          const l0 = rawKnotPlanes[lastIdx]!.origin;
          const la = rawKnotPlanes[lastIdx]!.along;
          above = la[0] * (px - l0[0]) + la[1] * (py - l0[1]) + la[2] * (pz - l0[2]);
          if (below < 0 || above > 0) return null;
          // Narrow directly to the single knot interval `[rawKnots[loIdx], rawKnots[hiIdx]]`.
          let loIdx: number = 0;
          let hiIdx: number = lastIdx;
          while (hiIdx - loIdx > 1) {
            const mid: number = (loIdx + hiIdx) >> 1;
            const mp = rawKnotPlanes[mid]!;
            const m0 = mp.origin;
            const ma = mp.along;
            const d: number = ma[0] * (px - m0[0]) + ma[1] * (py - m0[1]) + ma[2] * (pz - m0[2]);
            if (Math.abs(d) < ON) return rawKnots[mid]!;
            if (d > 0) {
              loIdx = mid;
              below = d;
            } else {
              hiIdx = mid;
              above = d;
            }
          }
          low = rawKnots[loIdx]!;
          high = rawKnots[hiIdx]!;
          // On a straight end span (no bend inside `(low, high)`), `ahead` is strictly linear -> O(1) exact root!
          if (high <= 0.5 || low >= joints.length - 1.5)
            return low + (high - low) * below / (below - above || 1);
        } else {
          firstPlane ??= frame(low);
          lastPlane ??= frame(high);
          const f0 = firstPlane.origin;
          const fa = firstPlane.along;
          below = fa[0] * (px - f0[0]) + fa[1] * (py - f0[1]) + fa[2] * (pz - f0[2]);
          const l0 = lastPlane.origin;
          const la = lastPlane.along;
          above = la[0] * (px - l0[0]) + la[1] * (py - l0[1]) + la[2] * (pz - l0[2]);
          if (below < 0 || above > 0) return null;
        }
        let held: number = 0;
        for (
          let round: number = 0;
          round < ROUNDS && high - low > EXACT;
          ++round
        ) {
          const place: number = low + (high - low) * below / (below - above || 1);
          const now: number = ahead(point, place, contactSection);
          if (Math.abs(now) < ON) {
            if (sagittal) {
              planeHeight = py;
              planeDepth = pz;
              planePlace = place;
            }
            return place;
          }
          if (now > 0) {
            low = place;
            below = now;
            if (held > 0) above *= 0.5;
            held = 1;
          } else {
            high = place;
            above = now;
            if (held < 0) below *= 0.5;
            held = -1;
          }
        }
        return (low + high) * 0.5;
      },
      bearing: (
        point: AutoMovieVector3Tuple,
        place: number,
      ): ReturnType<IHumanLimbTube["bearing"]> => {
        const px = point[0];
        const py = point[1];
        const pz = point[2];
        const { origin, side, front: before }: IHumanRigFrame = readFrame(place);
        const ox: number = px - origin[0];
        const oy: number = py - origin[1];
        const oz: number = pz - origin[2];
        const x: number = ox * side[0] + oy * side[1] + oz * side[2];
        const y: number = ox * before[0] + oy * before[1] + oz * before[2];
        const length: number = Math.sqrt(x * x + y * y) || 1;
        const invL: number = 1 / length;
        const ux: number = x * invL;
        const uy: number = y * invL;
        return {
          direction: AutoMovieGeometryMath.atan2(y, x) * (180 / Math.PI),
          out: [
            ux * side[0] + uy * before[0],
            ux * side[1] + uy * before[1],
            ux * side[2] + uy * before[2],
          ],
        };
      },
      over: (point, place, contact): number => {
        const px = point[0];
        const py = point[1];
        const pz = point[2];
        const section = readFrame(place);
        const { origin, side, front: before } = section;
        const ox: number = px - origin[0];
        const oy: number = py - origin[1];
        const oz: number = pz - origin[2];
        const middle = readMiddle(place);
        const mx = middle[0];
        const my = middle[1];
        const x: number = ox * side[0] + oy * side[1] + oz * side[2] - mx;
        const y: number = ox * before[0] + oy * before[1] + oz * before[2] - my;
        const length: number = Math.sqrt(x * x + y * y);
        const radius: number = skin.radius(place, AutoMovieGeometryMath.atan2(y, x) * (180 / Math.PI));
        if (contact) {
          const sx: number = mx + (length ? radius * x / length : radius);
          const sy: number = my + (length ? radius * y / length : 0);
          contact(position(section, sx, sy), position(section, mx, my));
        }
        return length - radius;
      },
    };
    if (into && skin === fitted) tube.over.borrow = {
      frame: tube.frame,
      placeOf: tube.placeOf,
      origin(place, out) {
        const p = readFrame(place).origin;
        frameHumanLimb.write(out, p[0], p[1], p[2]);
      },
    };
    tube.over.centre = (place) => {
      const section = readFrame(place);
      const middle = readMiddle(place);
      return position(section, middle[0], middle[1]);
    };
    return tube;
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
          ? 1 + (lumbar - 1) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(seat, highHip, place)
          : place <= waist
            ? lumbar
            : place < chest
              ? lumbar + (thoracic - lumbar) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(waist, chest, place)
              : place <= notch
                ? thoracic
                : thoracic + (1 - thoracic) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(notch, end, place);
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
  const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([front[0], 0, front[2]])!;
  const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(along, ahead);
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
  angles?: IHumanLimbAngles,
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
    angles,
  );
}
