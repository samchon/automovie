import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { layHumanNeckBase } from "./layHumanNeckBase";
import { layHumanTrunkWay } from "./layHumanTrunkWay";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** The front axis of the trunk starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];

type IMeasures = IHumanGirths
  & Pick<IAutoMovieHumanBodyMeasures, "sex" | "cervicaleHeight" | "cervicaleForward" | "sideNeckPointHeight" | "suprasternaleHeight">
  & Partial<Pick<IAutoMovieHumanBodyMeasures, "inseam" | "waistHeight">>;

/**
 * Lay the trunk's form on one person once, for the head and the trunk alike: its lower end at
 * the person's crotch, its levels at the person's heights and its neck through the person's
 * points.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the neck does not reach.
 */
export function layHumanTrunk(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: IMeasures,
  notes: IAutoMovieConstructionDiagnostic[] = [], form: IHumanLimbForm = HUMAN_TRUNK_FORM,
): IHumanTrunk {
  const [hips, root, atlas, foot] = ["hips", "neck", "atlas", "leftFoot"].map((name) => readHumanJoint(joints, name)) as
    [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const way: AutoMovieVector3Tuple[] = [...layHumanTrunkWay(hips, root), placeHumanNeckMiddle(root, atlas)];
  const laid: IHumanLimbForm = layHumanNeckBase(adaptTrunkForm(form, way, foot[1], body), way, body, noteHumanGirths(notes, "trunk"));
  const joint: number = way.length - 2;
  // The nape runs freely from the chest up to cervicale, so only the fit of the whole trunk gives the trunk's own neck.
  const { at }: IHumanLimbTube = prepareHumanLimbTube(laid, way, AHEAD, body, undefined, undefined, true);
  return { form: laid, way, neck: { at: (place, direction) => at(joint + place, direction) } };
}

/** Convert a vertical height along a monotonically ascending polyline `way` to its fractional bone place. */
function wayPlaceAtY(way: readonly AutoMovieVector3Tuple[], y: number): number {
  if (y <= way[0]![1]) {
    const dy: number = Math.max(1, way[1]![1] - way[0]![1]);
    return (y - way[0]![1]) / dy;
  }
  for (let i: number = 0; i + 1 < way.length; ++i) {
    const y0: number = way[i]![1];
    const y1: number = way[i + 1]![1];
    if (y <= y1 || i + 2 === way.length) {
      const dy: number = Math.max(1, y1 - y0);
      return i + (y - y0) / dy;
    }
  }
  return way.length - 1;
}

/**
 * Adapt a trunk form to the person's stated crotch height (`inseam`) and high-hip midpoint
 * so that these landmarks lie at the person's own heights.
 */
function adaptTrunkForm(
  form: IHumanLimbForm,
  way: readonly AutoMovieVector3Tuple[],
  ankleY: number,
  body: Partial<Pick<IAutoMovieHumanBodyMeasures, "inseam" | "waistHeight">>,
): IHumanLimbForm {
  const stations: IHumanLimbForm.IStation[] = form.stations.map((s) => ({ ...s }));
  let reach: IHumanLimbForm.IReach = { ...form.reach };
  let changed: boolean = false;

  // 1. Taper the trunk's lower pelvic floor smoothly to `ankleY + inseam` via `reach.round`
  // so `inseam` stays accurate without a blunt horizontal shelf or spline-station compression.
  if (body.inseam !== undefined && stations.length >= 3) {
    const crotchY: number = ankleY + body.inseam;
    const hipsY: number = way[0]![1];
    const unitY: number = Math.max(1, way[1]![1] - hipsY);
    const hipPlace: number = stations[2]!.place;
    const rawTip: number = (crotchY - hipsY) / unitY;
    // Guard against mismatched joints/body (e.g. unit fixtures); stay below the lower hip station.
    const targetTip: number = Math.min(hipPlace - 0.12, Math.max(reach.from - 0.1, rawTip));
    const taperFrom: number = Math.min(hipPlace, targetTip + 0.28);
    const targetFrom: number = Math.min(taperFrom - 0.04, targetTip + 0.025);
    if (taperFrom > targetTip + 0.06 && targetFrom > reach.from + 1e-4) {
      reach = {
        ...reach,
        from: targetFrom,
        root: Math.max(reach.root, targetFrom),
        ...(reach.seat !== undefined && { seat: Math.max(reach.seat, targetFrom) }),
        round: [...(reach.round ?? []), { from: taperFrom, to: targetTip, power: 2.2 }],
      };
      changed = true;
    }
  }

  // 2. Align the `highHipCircumference` station with the person's midpoint between `waistHeight` and `seat`.
  if (body.waistHeight !== undefined) {
    const highHipIdx: number = stations.findIndex(({ own }) => own === "highHipCircumference");
    const waistIdx: number = stations.findIndex(({ section }) => section === "waist");
    if (highHipIdx > 0 && waistIdx > highHipIdx) {
      const seatPlace: number = form.swellings.buttock?.place ?? 0.196;
      const seatY: number = way[0]![1] + seatPlace * Math.max(1, way[1]![1] - way[0]![1]);
      const targetPlace: number = wayPlaceAtY(way, 0.5 * (body.waistHeight + seatY));
      const lo: number = stations[highHipIdx - 1]!.place + 0.15;
      const hi: number = stations[waistIdx]!.place - 0.15;
      const clamped: number = Math.min(hi, Math.max(lo, targetPlace));
      if (Math.abs(clamped - stations[highHipIdx]!.place) > 1e-3) {
        stations[highHipIdx] = { ...stations[highHipIdx]!, place: clamped };
        changed = true;
      }
    }
  }

  return changed ? { ...form, stations, reach } : form;
}
