import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { raiseHumanBust } from "./raiseHumanBust";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
/** A breadth and a depth are read with a calliper, to a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/** The chest has the person's proportion when both agree to this share, a hundredth of a millimetre in its depth. */
const EVEN: number = 5e-5;
const ROUNDS: number = 60;
/** Millimetres of tape for a millimetre of breast that the search counts on at least. */
const LEAST: number = 0.25;
const SPANS: readonly [string, string] = ["Breadth", "Depth"];
const CHEST: readonly [string, string] = ["chestBreadth", "chestDepth"];
/** A section stands no farther out of its ellipse, nor in, than a convex or in-box four-fold oval does. */
const SQUARE: readonly [number, number] = [-0.25, 0.35];

/** Sample a section's 360 radii once for shared tape and calliper evaluation. */
function sampleSection(skin: IHumanLimbSkin, place: number): Float64Array {
  const radii: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
  for (let i: number = 0; i < radii.length; ++i) radii[i] = skin.radius(place, i);
  return radii;
}

/** The three trial heights in a round share the same open rib cage. */
function projectBust(ribs: Float64Array, mound: IHumanMound | undefined): Float64Array {
  if (!mound) return ribs;
  const raised: Float64Array = new Float64Array(ribs.length);
  for (let i: number = 0; i < ribs.length; ++i) raised[i] = raiseHumanBust(ribs[i]!, mound, i, 0);
  return raised;
}

/**
 * Carry the proportion and the squareness of the sections straight over the stations between
 * two named ones, as the high hip between hip and waist or the ribs between waist and chest.
 * The person's own measures set both at the named sections. A station that kept those of the
 * form would put its girth into the breadth where its neighbours have it in the corners, and
 * the side would swell and fall between them.
 */
function interpolateIntermediateSections(stations: IHumanLimbForm.IStation[]): void {
  const anchors: number[] = [];
  for (let i: number = 0; i < stations.length; ++i)
    if (stations[i]!.section !== undefined) anchors.push(i);
  for (let k: number = 0; k + 1 < anchors.length; ++k) {
    const a: number = anchors[k]!;
    const b: number = anchors[k + 1]!;
    const from: IHumanLimbForm.IStation = stations[a]!;
    const to: IHumanLimbForm.IStation = stations[b]!;
    const span: number = to.place - from.place;
    if (span <= 0) continue;
    for (let j: number = a + 1; j < b; ++j) {
      const station: IHumanLimbForm.IStation = stations[j]!;
      if (station.section !== undefined) continue;
      const t: number = (station.place - from.place) / span;
      stations[j] = { ...station, ratio: (1 - t) * from.ratio + t * to.ratio, square: (1 - t) * from.square + t * to.square };
    }
  }
}
/**
 * Skin of a person's limb with the tapes that were asked for.
 *
 * A tape rises with the radius of its own station almost alone, by a full turn
 * for each millimetre. Newton's method with that slope corrects all stations at
 * once until every tape agrees. Where the person's breadth and depth are known,
 * they set the radius and the ratio, and the tape sets how square the section
 * is. If no such section has all three, the tape and the ratio stand. Where only one of
 * the two is known, the tape sets the radius and that one the ratio. The tape over the
 * bust sets the projection of the breasts, which is never negative, and their
 * points stand on the section as far apart as the person's do.
 *
 * The breadth and the depth of the chest are taken over the breasts. They set the
 * radius and the ratio of its section, and the tape over the bust sets the breasts
 * on it. Where the tape is shorter than that section, the section has the girth of
 * its station and the proportion of the two, and what this leaves of them is told.
 *
 * A free end closes round only after that, so a tape there is the one before the
 * skin closes. Where swellings leave no such skin, the nearest one stands.
 *
 * @param miss Told of each measure that the skin does not reach.
 */
export function fitHumanLimb(
  form: IHumanLimbForm, { girths, owns = {}, swellings, sections = {}, chest, breast }: IHumanLimbMeasures, miss?: HumanGirthMiss,
): IHumanLimbSkin {
  const ribs: number = chest && form.breast ? form.stations.findIndex(({ section }) => section === "chest") : -1;
  const initialStations: IHumanLimbForm.IStation[] = [...form.stations];
  interpolateIntermediateSections(initialStations);
  let state: IState = {
    radii: girths.map((girth) => girth / (2 * Math.PI)), stations: initialStations, height: 0, before: null,
    held: girths.map((_, i) => i !== ribs && sections[i]?.every((span) => span !== undefined) !== true),
  };
  const open: IHumanLimbForm.IReach = { ...form.reach, round: undefined };
  const moundAt = (skin: IHumanLimbSkin, height: number): IHumanMound | undefined =>
    breast && form.breast
      ? { ...form.breast, height, direction: aimHumanBreast(skin, form.breast.place, breast.width, height) }
      : undefined;
  let best: { readonly state: IState; readonly misses: readonly IMiss[]; readonly worst: number } | undefined;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const { radii, stations, height, held }: IState = state;
    const bare: IHumanLimbSkin = shapeHumanLimb({ ...form, stations, reach: open }, radii, swellings);
    const misses: IMiss[] = [];
    const next = { radii: [...radii], stations: [...stations], height, held: [...held], before: state.before };
    form.stations.forEach(({ place, girth, section, calipers, level, median, outside }, i) => {
      if (outside !== undefined) {
        const drawn: number = bare.radius(place, 180) - bare.middle(place)[0];
        misses.push(weigh("the outer side", place, outside, drawn, CALLIPER));
        next.stations[i] = { ...next.stations[i]!, side: stations[i]!.side - (outside - drawn) / radii[i]! };
      }
      if (median) {
        const [, middle]: readonly [number, number] = bare.middle(place);
        const own: IHumanLimbForm.IStation = stations[i]!;
        const behind: number = own.behind ?? 2 * own.ratio / (1 + own.ratio) - own.front;
        // The skin follows either side by as much as that side moves.
        const off = (measure: string, asked: number, drawn: number): number => {
          misses.push(weigh(level ?? measure, place, asked, drawn, CALLIPER));
          return (asked - drawn) / radii[i]!;
        };
        next.stations[i] = {
          ...next.stations[i]!,
          ...(median.front !== undefined && { front: own.front + off("the median in front",median.front, middle + bare.radius(place, 90)) }),
          ...(typeof median.behind === "number" && { behind: behind - off("the median behind",median.behind, middle - bare.radius(place, 270)) }),
        };
        // Between two sides that the median sets, a tape has nothing left to size.
        if (median.front !== undefined && median.behind !== undefined) return;
      }
      // The breadth and the depth over the breasts size this one below.
      if (i === ribs && !held[i]) return;
      const own: readonly (number | undefined)[] | undefined = sections[i];
      const sampled: Float64Array | ((direction: number) => number) = own
        ? sampleSection(bare, place)
        : (direction: number): number => bare.radius(place, direction);
      const drawn: number = tapeHumanSkin(sampled);
      const error: number = girths[i]! - drawn;
      misses.push(weigh(owns[i] ?? Object.keys(girth).join(" with "), place, girths[i]!, drawn, TOLERANCE));
      if (!own) {
        next.radii[i] = radii[i]! + error / (2 * Math.PI);
        return;
      }
      const [breadth, depth]: [number, number] = [spanHumanSkin(sampled, 0), spanHumanSkin(sampled, 90)];
      // Round one tape the other of the two gives way by about the share that the known one takes.
      const size: readonly [number, number] = [own[0] ?? breadth * depth / own[1]!, own[1] ?? breadth * depth / own[0]!];
      const both: boolean = own[0] !== undefined && own[1] !== undefined;
      [breadth, depth].forEach((span, k) => {
        if (own[k] !== undefined) misses.push(weigh(calipers?.[k] ?? `${section}${SPANS[k]}`, place, size[k]!, span, CALLIPER, both && held[i]));
      });
      const { ratio, square }: IHumanLimbForm.IStation = stations[i]!;
      const turned: number = ratio * (size[1] / size[0]) / (depth / breadth);
      const wanted: number = square + (error - Math.PI * (size[0] + size[1] - breadth - depth) / 2) / (Math.PI * radii[i]!);
      const near: number = Math.min(SQUARE[1], Math.max(SQUARE[0], wanted));
      // A search may pass an edge once on its way.
      next.held[i] = held[i]! || (round > ROUNDS / 3 && near !== wanted);
      next.stations[i] = { ...next.stations[i]!, ratio: turned, square: next.held[i] ? square : near };
      next.radii[i] = radii[i]! + (next.held[i] ? error / (2 * Math.PI) : (size[0] + size[1] - breadth - depth) / 4);
    });
    const mound: IHumanMound | undefined = moundAt(bare, height);
    const ribSection: Float64Array | null = form.breast && (breast || (chest && ribs >= 0))
      ? sampleSection(bare, form.breast.place)
      : null;
    const fullBust: Float64Array | null = ribSection && projectBust(ribSection, mound);
    let uneven: number = 0;
    if (breast && form.breast) {
      const { place } = form.breast;
      const drawn: number = tapeHumanSkin(fullBust!);
      const slope: number = tapeHumanSkin(projectBust(ribSection!, moundAt(bare, height + 1))) - drawn;
      // Where the breadth and the depth over the breasts hold the section, it gives way under a breast that grows, and the
      // tape rises by a part only. Two rounds tell that part.
      const { before } = state;
      const rise: number = before && Math.abs(height - before.height) > 1e-6 ? Math.min(slope, (drawn - before.drawn) / (height - before.height)) : slope;
      const maxHeight: number = breast.girth / (2 * Math.PI);
      const clampedLow: boolean = height === 0 && drawn > breast.girth + TOLERANCE;
      const clampedHigh: boolean = height >= maxHeight - 1e-6 && drawn < breast.girth - TOLERANCE;
      misses.push(weigh("chestCircumference", place, breast.girth, drawn, TOLERANCE, (ribs < 0 || held[ribs]!) && clampedLow));
      if (height > 0) {
        const direction: number = mound!.direction;
        misses.push(weigh(
          "bustPointWidth",
          place,
          breast.width,
          2 * raiseHumanBust(bare.radius(place, direction), mound!, direction, 0) * AutoMovieGeometryMath.cos(direction * Math.PI / 180),
          CALLIPER,
          true,
        ));
      }
      // Without breasts the tape is still longer than the one that was asked for, or even at full projection shorter than it.
      // A search may pass through either once on its way.
      if (ribs >= 0 && round > ROUNDS / 3 && (clampedLow || clampedHigh)) next.held[ribs] = true;
      next.height = Math.min(maxHeight, Math.max(0, height + (breast.girth - drawn) / Math.max(LEAST, rise)));
      next.before = ribs >= 0 && next.held[ribs] !== held[ribs] ? null : { height, drawn };
    }
    if (chest && form.breast && ribs >= 0) {
      const { place } = form.breast;
      const spans = (sampled: Float64Array): [number, number] => [spanHumanSkin(sampled, 0), spanHumanSkin(sampled, 90)];
      const proportion = ([breadth, depth]: readonly [number, number]): number => chest[1] / chest[0] / (depth / breadth);
      const drawn: [number, number] = spans(fullBust!);
      misses.push(...drawn.map((span, k) => weigh(CHEST[k]!, place, chest[k]!, span, CALLIPER, held[ribs])));
      uneven = Math.abs(proportion(drawn) - 1) / EVEN;
      // The section is sized under the breast that the next round has. Under the present one the two would chase each other.
      const [breadth, depth]: [number, number] = spans(projectBust(ribSection!, moundAt(bare, next.height)));
      next.stations[ribs] = { ...next.stations[ribs]!, ratio: stations[ribs]!.ratio * proportion([breadth, depth]) };
      if (!held[ribs]) next.radii[ribs] = radii[ribs]! + (chest[0] + chest[1] - breadth - depth) / 4;
    }
    interpolateIntermediateSections(next.stations);
    const worst: number = Math.max(uneven, ...misses.map(({ off, yields }) => (yields ? 0 : off)));
    if (!best || worst < best.worst) best = { state, misses, worst };
    if (worst <= 0.1) break;
    state = next;
  }
  for (const { measure, place, asked, drawn, off } of best!.misses) if (off > 1) miss?.(measure, place, asked, drawn);
  const { radii, stations, height }: IState = best!.state;
  const fitted: IHumanLimbForm = { ...form, stations };
  const skin: IHumanLimbSkin = shapeHumanLimb(fitted, radii, swellings);
  const mound: IHumanMound | undefined = moundAt(skin, height);
  return mound ? shapeHumanLimb(fitted, radii, swellings, mound) : skin;
}

function weigh(measure: string, place: number, asked: number, drawn: number, tolerance: number, yields: boolean = false): IMiss {
  return { measure, place, asked, drawn, off: Math.abs(asked - drawn) / tolerance, yields };
}

interface IState {
  readonly radii: readonly number[];
  readonly stations: readonly IHumanLimbForm.IStation[];
  /** Projection of the breasts. */
  readonly height: number;
  /** Projection and tape of the round before. */
  readonly before: { readonly height: number; readonly drawn: number } | null;
  /** The section keeps its squareness, so its breadth and depth yield to the tape. */
  readonly held: readonly boolean[];
}

/** One measure against its skin. */
interface IMiss {
  readonly measure: string;
  readonly place: number;
  readonly asked: number;
  readonly drawn: number;
  /** Above 1 where they do not agree. */
  readonly off: number;
  /** The search does not wait for it. */
  readonly yields: boolean;
}
