import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import type { IHumanChinFloor } from "../face/IHumanChinFloor";
import { noteHumanGirths } from "../noteHumanGirths";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanHipHeights } from "./IHumanHipHeights";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { carryHumanForm } from "./carryHumanForm";
import type { coupleHumanTrunkTapes } from "./coupleHumanTrunkTapes";
import { frameHumanLimb } from "./frameHumanLimb";
import { humanHipHeightsOf } from "./humanHipHeightsOf";
import { layHumanBack } from "./layHumanBack";
import { layHumanBust } from "./layHumanBust";
import { layHumanHipLevels } from "./layHumanHipLevels";
import { layHumanNeckBase } from "./layHumanNeckBase";
import { layHumanTrunkWay } from "./layHumanTrunkWay";
import { placeHumanHeight } from "./placeHumanHeight";
import { placeHumanNeckMiddle } from "./placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** The front axis of the trunk starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
/**
 * Lay the trunk's form on one person and fit its skin once, for the head and the body alike: its
 * lower end at the person's crotch, its buttocks at the person's seat and its neck through the
 * person's points.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward.
 * @param notes Takes what the trunk does not reach.
 * @param floor Floor under the person's chin, before whose end the throat may not meet it.
 */
export function layHumanTrunk(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: IMeasures,
  notes: IAutoMovieConstructionDiagnostic[] = [], form: IHumanLimbForm = HUMAN_TRUNK_FORM, floor?: Pick<IHumanChinFloor, "way" | "end">,
): IHumanTrunk {
  const [hips, root, atlas, foot] = ["hips", "neck", "atlas", "leftFoot"].map(
    (name) => readHumanJoint(joints, name),
  ) as
    [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const way: AutoMovieVector3Tuple[] = [
    ...layHumanTrunkWay(hips, root),
    placeHumanNeckMiddle(root, atlas),
  ];
  const hip: IHumanLimbForm = adaptTrunkForm(
    form,
    way,
    humanHipHeightsOf(foot[1], body),
    notes,
  );
  const waistStation = hip.stations.find(({ section }) => section === "waist")?.place;
  const backArc: layHumanBack.IArc | undefined = waistStation !== undefined
    ? layHumanBack.solve(frameHumanLimb(way, AHEAD)(waistStation).origin[1], [0, body.cervicaleHeight, body.cervicaleForward], body)
    : undefined;
  const joint: number = way.length - 2;
  let busted: IHumanLimbForm = hip;
  let earlier: IHumanLimbForm | undefined;
  const reads: NonNullable<ReturnType<typeof layHumanBust>>[] = [];
  let nearest: IRound | undefined;
  let rest: IHumanLimbTube["rest"];
  let previous: coupleHumanTrunkTapes.IReading | undefined;
  let proposal: readonly [number, number] | undefined;
  const effort = { fits: 0, rounds: 0, trials: 0 };
  const fold = body.breastFoldHeight !== undefined && (body.sex === "female" || body.breastProjection !== undefined)
    ? placeHumanHeight(way, body.breastFoldHeight) : null;
  for (let round: number = 1;; ++round) {
    const told: IAutoMovieConstructionDiagnostic[] = [];
    const miss: HumanGirthMiss = noteHumanGirths(told, "trunk");
    let neck = 0;
    let base = 0;
    let block: layHumanNeckBase.IBlock | undefined;
    // Moving the apex for its upright tape must leave a stated fold
    // at its standing level. Carry the rib tape and its supports too.
    if (fold !== null && waistStation !== undefined && busted.breast) {
      const { place } = busted.breast;
      const prior = place - busted.breast.fold;
      if (waistStation < prior && prior < place && waistStation < fold && fold < place && prior !== fold)
        busted = carryHumanForm(busted, [0, waistStation, prior, place], [0, waistStation, fold, place]);
    }
    // The neck needs the chest under it, and the tape down to the bust starts at the neck. The nape runs freely from the
    // chest up to cervicale, so only the fit of the whole trunk gives the trunk's own neck.
    const laid: IHumanLimbForm = layHumanNeckBase(
      busted,
      way,
      body,
      miss,
      floor,
      earlier,
      backArc,
      undefined,
      (first, second, response) => {
        neck = first;
        base = second;
        block = response;
      },
      proposal,
    );
    // Another level of the bust hardly moves the other sections, so each fit starts where the last one rested.
    const tube: IHumanLimbTube = prepareHumanLimbTube(
      laid,
      way,
      AHEAD,
      body,
      miss,
      undefined,
      true,
      0,
      rest,
      backArc,
    );
    rest = tube.rest;
    effort.fits += 1;
    effort.rounds += rest?.rounds ?? 0;
    effort.trials += rest?.trials ?? 0;
    const bust: ReturnType<typeof layHumanBust> = layHumanBust(
      busted,
      way,
      { form: laid, tube },
      body,
      reads,
      // A failed retry ends the search. Keep that reason on the
      // selected drawing without importing other misses of this trial.
      nearest?.miss.missing ?? miss.missing,
      block ? { block, previous, radius: body.neckCircumference / (2 * Math.PI) } : undefined,
    );
    const off: number = bust
      ? Math.abs(bust.drawn - body.sideNeckToBustPoint!)
      : body.sideNeckToBustPoint === undefined ? 0 : Infinity;
    // Eliminate the two neck variables at each chest level before
    // advancing the remaining path secant. Keep a closed path and
    // neck girth priority at a pinned base. Once the girth fits,
    // compare the two remaining excesses in their own tape units.
    const rank = [
      Number(!Number.isFinite(off)),
      Math.max(0, neck - 1),
      Math.max(0, base - 1, off / BUST - 1),
      off,
    ];
    const first = nearest ? rank.findIndex((value, index) => value !== nearest!.rank[index]) : -1;
    if (!nearest || (first >= 0 && rank[first]! < nearest.rank[first]!))
      nearest = { off, rank, laid, tube, bust, told, miss };
    if (bust?.next && round < ROUNDS) {
      previous = block ? { block, place: bust.place, path: bust.drawn - body.sideNeckToBustPoint! } : undefined;
      proposal = bust.proposal;
      reads.push(bust);
      [busted, earlier] = [bust.next, laid];
      continue;
    }
    return finish(nearest);
  }

  function finish({ off, laid, tube, bust, told, miss }: IRound): IHumanTrunk {
    const mound = tube.mound;
    if (mound && mound.height > 0) {
      const bottom = tube.frame(mound.place - mound.fold).origin[1];
      if (body.breastFoldHeight !== undefined && Math.abs(body.breastFoldHeight - bottom) > BUST)
        miss("breastFoldHeight", mound.place - mound.fold, body.breastFoldHeight, bottom,
          "The fold must stay above the waist and below the bust point.");
      if (mound.sag !== undefined) {
        const rise = tube.frame(mound.place).origin[1] - bottom;
        const limit = Math.max(0, 9 * (4 * 27 / 3125) * rise);
        if (mound.sag > limit)
          miss("breastSag", mound.place, mound.sag, limit, "The lower pole must stay above the rib tape.");
      }
    } else if (body.breastFoldHeight !== undefined || body.breastBaseWidth !== undefined ||
      body.breastProjection !== undefined || body.breastUpperFullness !== undefined || body.breastSag !== undefined) {
      told.push({
        node: "trunk", contract: "the measured breast profile has a projected section",
        detail: "No breast projects from the fitted chest. Its attachment, fullness and sag remain unresolved.",
      });
    }
    if (bust && off > BUST)
      miss("sideNeckToBustPoint", bust.place, body.sideNeckToBustPoint!, bust.drawn);
    notes.push(...told);
    return {
      form: withShoulderDepths(laid, tube, body),
      way,
      shoulderJoints: joints,
      neck: {
        chinDrop: layHumanNeckBase.chinDrop(body, floor),
        at: (place, direction) => tube.at(joint + place, direction),
      },
      tube,
      effort,
    ...(bust && { bust: { place: bust.place, turn: bust.turn, side: { place: bust.side.place, turn: bust.side.turn } } }),
    };
  }
}

/** One laid trunk, and how far its tape down to the bust is off, in millimetres. */
interface IRound {
  readonly off: number;
  readonly rank: readonly number[];
  readonly laid: IHumanLimbForm;
  readonly tube: IHumanLimbTube;
  readonly bust: ReturnType<typeof layHumanBust>;
  readonly told: IAutoMovieConstructionDiagnostic[];
  readonly miss: HumanGirthMiss;
}
/** A tape down to the bust that is farther off than this, in millimetres, is told. */
const BUST: number = 1;

const ROUNDS: number = 6;

/**
 * The shoulder section turns with the spine. An arm angled forward
 * crosses its ridge at a different place than one laid in the frontal
 * plane. Carry the actual standing depths only after the final fit.
 */
function withShoulderDepths(
  form: IHumanLimbForm, tube: IHumanLimbTube, body: IMeasures,
): IHumanLimbForm {
  const { shoulder } = form;
  if (!shoulder) return form;
  let depths: IHumanLimbForm.IShoulder["depths"];
  return {
    ...form,
    shoulder: {
      ...shoulder,
      get depths() {
        depths ??= shoulderDepths(form.stations, tube, body, shoulder.base ?? body.acromialHeight);
        return depths;
      },
    },
  };
}

/** Only a fitted arm needs the forward coordinate of the trunk at each shoulder level. */
function shoulderDepths(
  stations: IHumanLimbForm["stations"], tube: IHumanLimbTube, body: IMeasures, base: number,
): readonly (readonly [number, number])[] {
  const depths: [number, number][] = [[base, humanAcromionForward(body)]];
  for (const station of stations) {
    if (station.alone && station.alone !== "side") continue;
    const end = station.level === "sideNeck" || station.also === "sideNeck";
    if (end) {
      depths.push([body.sideNeckPointHeight, tube.at(station.place, 0)[2]]);
      break;
    }
    if (station.beside === undefined) continue;
    const [, up, ahead] = tube.at(station.place, 0);
    if (up > depths.at(-1)![0] && up < body.sideNeckPointHeight)
      depths.push([up, ahead]);
  }
  return depths;
}

type IMeasures = IHumanGirths
  & Pick<IAutoMovieHumanBodyMeasures, "sex" | "stature" | "acromialHeight" | "biacromialBreadth" | "cervicaleHeight" | "cervicaleForward" | "sideNeckPointHeight" | "suprasternaleHeight">
  & Partial<Pick<IAutoMovieHumanBodyMeasures, "inseam" | "buttockHeight" | "waistHeight" | "backNeckToWaist" | "sideNeckToBustPoint">>;

/** Lay the levels of the hip on the person, where the heights allow it. */
function adaptTrunkForm(
  form: IHumanLimbForm, way: readonly AutoMovieVector3Tuple[], heights: IHumanHipHeights | null,
  notes: IAutoMovieConstructionDiagnostic[],
): IHumanLimbForm {
  if (!heights || !form.hip) return form;
  const laid: IHumanLimbForm | null = layHumanHipLevels(form, way, heights);
  if (laid) return laid;
  notes.push({
    node: "trunk",
    contract: "the heights that were asked for",
    detail: `The crotch at ${heights.crotch.toFixed(1)} mm, the seat at ${heights.seat.toFixed(1)} mm, the high hip at ${heights.highHip.toFixed(1)} mm and the waist at ${heights.waist.toFixed(1)} mm do not follow one another upwards along the trunk below the chest, so it keeps the heights of the form.`,
  });
  return form;
}
