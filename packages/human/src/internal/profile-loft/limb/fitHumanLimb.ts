import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { pointHumanBust } from "./pointHumanBust";
import { raiseHumanBust } from "./raiseHumanBust";
import { settleHumanSizes } from "./settleHumanSizes";
import { shapeHumanLimb } from "./shapeHumanLimb";
import { spanHumanSkin } from "./spanHumanSkin";
import { stepHumanSection } from "./stepHumanSection";
import { tapeHumanSkin } from "./tapeHumanSkin";

/** Tapes that agree this closely, in millimetres, are the same to a tailor. */
const TOLERANCE: number = 0.01;
/** A breadth and a depth are read with a calliper, to a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/**
 * ESTIMATE: millimetres by which the girth of a person's ribs under the breasts, and their depth, differ from those of the form. No
 * measure reads them, so they only choose among the chests that have what is measured.
 */
const CAGE: { readonly girth: number; readonly depth: number } = { girth: 20, depth: 10 };
/** Skin that comes forward by this much on a degree is level enough for a bust point, in millimetres. It counts far more than the form's ribs do. */
const SLANT: number = 0.05;
/** The half axes of the ribs lie between these shares of the mean radius of the chest. */
const AXIS: readonly [least: number, most: number] = [0.1, 2];
/** Millimetres that stand for a whole squareness where it is found together with lengths: a corner moves by about as many. */
const SQUARED: number = 100;
/** Steps that the sizes of the chest take together before the other stations take theirs. */
const TOGETHER: number = 3;
const ROUNDS: number = 60;
/** Millimetres of tape for a millimetre of breast that the search counts on at least. */
const LEAST: number = 0.25;
/** Shares of the way of a least tape at which it is read, beside its own level. */
const TIGHTEST: readonly number[] = [0.25, 0.5, 0.75, 1];
/** Degrees beside an axis at which the farthest point of a section is looked for. Between two of them a round of 90 mm hides 0.03 mm at most. */
const ASIDE: readonly number[] = Array.from({ length: 31 }, (_, i) => 3 * i - 45);
/** Way to both sides of the waist, in bones, over which its girth must not fall. */
const LEVEL: number = 0.02;
/** Millimetres of girth for a bone beside the waist that pass for level. The flattest waist, 5 mm less than the ribs, then lies within 1 mm of its height. */
const LEAN: number = 1;
const SPANS: readonly [string, string] = ["Breadth", "Depth"];
const CHEST: readonly [string, string] = ["chestBreadth", "chestDepth"];

/** Sample a section's 360 radii once for shared tape and calliper evaluation. */
function sampleSection(skin: IHumanLimbSkin, place: number): Float64Array {
  const radii: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
  for (let i: number = 0; i < radii.length; ++i) radii[i] = skin.radius(place, i);
  return radii;
}

/** How far a section reaches to one side. A muscle beside the axis can stand out farther than the skin on it. */
function reachSection(skin: IHumanLimbSkin, place: number, side: 0 | 180): number {
  return Math.max(...ASIDE.map((off) => skin.radius(place, (side + off + 360) % 360) * HUMAN_TAPE_DIRECTIONS[(off + 360) % 360]!.cos));
}

/** Raise the breasts out of the sampled ribs. */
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
 *
 * Over the chest nothing measures the squareness, so it runs on up to that at the notch, where the shoulder points and the
 * median lay the section. A chest whose corners ended at the next station would stand out of the back as a shelf.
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
  const [chest, notch]: number[] = [stations.findIndex(({ section }) => section === "chest"), stations.findIndex(({ level }) => level === "suprasternale")];
  if (chest! < 0) return;
  const [low, high]: (IHumanLimbForm.IStation | undefined)[] = [stations[chest!], stations[notch!]];
  for (let j: number = chest! + 1; j < notch!; ++j) {
    const t: number = (stations[j]!.place - low!.place) / (high!.place - low!.place);
    stations[j] = {
      ...stations[j]!, square: (1 - t) * low!.square + t * high!.square,
      ...(high!.squareAhead !== undefined && { squareAhead: (1 - t) * low!.square + t * high!.squareAhead }),
    };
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
 * The waist is taken where the trunk is narrowest. Where its tape is shorter than those beside it, the sides pass it
 * with the slope that makes it the least one, whatever the marks beside it add.
 *
 * The breadth and the depth of the chest are taken over the breasts, as the tape over the bust is. Each of the three changes with the
 * axes and the squareness of the ribs and with the height of the breasts, so `settleHumanSizes` finds all four of these together. Of the
 * chests that have the three, it is the one whose breasts stand foremost at the bust points, and whose ribs then come nearest to the
 * girth and the proportion of the form. If none has all three, the tape goes before the breadth and the depth, and what this leaves of
 * them is told.
 *
 * A free end closes round only after that, so a tape there is the one before the
 * skin closes. Where swellings leave no such skin, the nearest one stands.
 *
 * @param miss Told of each measure that the skin does not reach.
 */
export function fitHumanLimb(
  form: IHumanLimbForm, { girths, owns = {}, swellings, sections = {}, chest, breast }: IHumanLimbMeasures, miss?: HumanGirthMiss,
): IHumanLimbSkin {
  const ribs: number = chest && breast && form.breast ? form.stations.findIndex(({ section }) => section === "chest") : -1;
  const initialStations: IHumanLimbForm.IStation[] = [...form.stations];
  const initialRadii: readonly number[] = girths.map((girth) => girth / (2 * Math.PI));
  interpolateIntermediateSections(initialStations);
  let state: IState = {
    radii: initialRadii, stations: initialStations, height: 0,
    held: girths.map((_, i) => sections[i]?.every((span) => span !== undefined) !== true),
  };
  const open: IHumanLimbForm.IReach = { ...form.reach, round: undefined };
  const base: IHumanLimbForm["breast"] = breast && form.breast && { ...form.breast };
  const moundAt = (skin: IHumanLimbSkin, height: number): IHumanMound | undefined =>
    base && { ...base, height, direction: aimHumanBreast(skin, base, breast!.width, height).direction };
  let best: { readonly state: IState; readonly misses: readonly IMiss[]; readonly far: number } | undefined;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const { radii, stations, height, held }: IState = state;
    const cut: IHumanLimbSkin = shapeHumanLimb({ ...form, stations, reach: open }, radii, swellings);
    const whole: IHumanLimbSkin = open.wall ? shapeHumanLimb({ ...form, stations, reach: { ...open, wall: undefined } }, radii, swellings) : cut;
    const misses: IMiss[] = [];
    const next = { radii: [...radii], stations: [...stations], height, held: [...held] };
    // Sides that the median sets keep their millimetres while the radius under them changes.
    const sides: { front?: number; behind?: number; more: number }[] = stations.map(() => ({ more: 0 }));
    const step = (i: number, skin: Float64Array, size: Parameters<typeof stepHumanSection>[3], error: number): void => {
      const { ratio, square, front }: IHumanLimbForm.IStation = stations[i]!;
      const { behind, more } = sides[i]!;
      const nearer = stepHumanSection(
        { radius: radii[i]!, ratio, square, held: held[i]! }, behind === undefined ? null : [behind - more + front * radii[i]!, more],
        skin, size, error, round > ROUNDS / 3);
      next.stations[i] = { ...next.stations[i]!, ratio: nearer.ratio, square: nearer.square };
      [next.radii[i], next.held[i]] = [nearer.radius, nearer.held];
    };
    form.stations.forEach(({ place, girth, least, section, calipers, level, median, outside, beside, alone }, i) => {
      // The stated sides are those of the section's own form. The tape goes round what the plane beside the limb leaves of it.
      let [inner, outer]: [number, number] = [0, 0];
      if (beside !== undefined) {
        const drawn: number = whole.middle(place)[0] + (outside === undefined ? whole.radius(place, 0) : reachSection(whole, place, 0));
        misses.push(weigh("the half breadth", place, beside, drawn, CALLIPER));
        inner = beside - drawn;
      }
      if (outside !== undefined) {
        const drawn: number = reachSection(whole, place, 180) - whole.middle(place)[0];
        misses.push(weigh("the outer side", place, outside, drawn, CALLIPER));
        outer = outside - drawn;
      }
      // One side alone widens the section or moves it. Both together do the one by their mean and the other by half their difference.
      const wider: number = beside === undefined ? 0 : outside === undefined ? inner : (inner + outer) / 2;
      if (beside !== undefined) {
        const full: number = 2 * radii[i]!;
        next.stations[i] = { ...next.stations[i]!, ratio: full / (full / (1 + stations[i]!.ratio) + wider) - 1 };
        if (alone === "side") return;
      }
      if (outside !== undefined) next.stations[i] = { ...next.stations[i]!, side: stations[i]!.side + (wider - outer) / radii[i]! };
      if (median) {
        const [, middle]: readonly [number, number] = whole.middle(place);
        const own: IHumanLimbForm.IStation = stations[i]!;
        // The skin follows either side by as much as that side moves.
        const off = (measure: string, asked: number, drawn: number): number => {
          misses.push(weigh(level ?? measure, place, asked, drawn, CALLIPER));
          return asked - drawn;
        };
        // The front counts from the depth of the ratio, which goes back by as much as the breadth grows.
        if (typeof median.front === "number")
          sides[i]!.front = own.front * radii[i]! + wider + off("the median in front", median.front, middle + whole.radius(place, 90));
        if (typeof median.behind === "number") {
          const more: number = -off("the median behind", median.behind, middle - whole.radius(place, 270));
          sides[i] = { ...sides[i]!, behind: (own.behind ?? 2 * own.ratio / (1 + own.ratio) - own.front) * radii[i]! + more, more };
        }
        // Between two sides that the median sets, a tape has nothing left to size.
        if (typeof median.front === "number" && median.behind !== undefined) return;
      }
      if (alone) return;
      // The breadth and the depth over the breasts size this one below.
      if (i === ribs) return;
      const own: readonly (number | undefined)[] | undefined = sections[i];
      const sampled: Float64Array = sampleSection(cut, place);
      const drawn: number = Math.min(tapeHumanSkin(sampled), ...(least ? TIGHTEST.map((share) => tapeHumanSkin(sampleSection(cut, place + share * least))) : []));
      const error: number = girths[i]! - drawn;
      misses.push(weigh(owns[i] ?? Object.keys(girth).join(" with "), place, girths[i]!, drawn, TOLERANCE));
      // The waist is the least section between the crest and the ribs. The marks beside it would take that to another height, so its sides lean against them.
      if (section === "waist" && girths[i]! < Math.min(girths[i - 1] ?? 0, girths[i + 1] ?? 0)) {
        const [below, above]: [number, number] = [tapeHumanSkin(sampleSection(cut, place - LEVEL)), tapeHumanSkin(sampleSection(cut, place + LEVEL))];
        const rise: number = (above - below) / (2 * LEVEL);
        misses.push({ measure: owns[i] ?? Object.keys(girth).join(" with "), place, asked: girths[i]!, drawn: Math.min(below, above), off: Math.abs(rise) / LEAN, yields: false });
        next.stations[i] = { ...next.stations[i]!, lean: (stations[i]!.lean ?? 0) - rise / Math.PI };
      }
      if (!own) {
        next.radii[i] = radii[i]! + error / (2 * Math.PI);
        return;
      }
      const both: boolean = own[0] !== undefined && own[1] !== undefined;
      [0, 90].forEach((way, k) => {
        if (own[k] !== undefined) misses.push(weigh(calipers?.[k] ?? `${section}${SPANS[k]}`, place, own[k]!, spanHumanSkin(sampled, way), CALLIPER, both && held[i]));
      });
      step(i, sampled, [own[0], own[1]], error);
    });
    const mound: IHumanMound | undefined = moundAt(cut, height);
    /** How far the chest still goes to where its sizes rest, against a calliper. */
    let moved: number = 0;
    if (breast && base) {
      const { place } = base;
      const ribSection: Float64Array = sampleSection(cut, place);
      const fullBust: Float64Array = projectBust(ribSection, mound);
      const drawn: number = tapeHumanSkin(fullBust);
      const highest: number = breast.girth / (2 * Math.PI);
      // Without breasts the tape is still longer than the one that was asked for. A chest that rests where not all its sizes meet is the nearest one.
      const least: boolean = height === 0 && drawn > breast.girth + TOLERANCE;
      misses.push(weigh("chestCircumference", place, breast.girth, drawn, TOLERANCE, ribs >= 0 || least));
      if (height > 0) misses.push(weigh("bustPointWidth", place, breast.width, 2 * pointHumanBust(fullBust), CALLIPER, true));
      if (chest && ribs >= 0) {
        misses.push(...[0, 90].map((way, k) => weigh(CHEST[k]!, place, chest[k]!, spanHumanSkin(fullBust, way), CALLIPER, true)));
        const own: IHumanLimbForm.IStation = stations[ribs]!;
        const lay = ([across, ahead, square]: readonly number[]): { readonly radius: number; readonly station: IHumanLimbForm.IStation } => {
          const radius: number = (across! + ahead!) / 2;
          const { behind }: { behind?: number } = sides[ribs]!;
          return { radius, station: { ...own, ratio: ahead! / across!, square: square! / SQUARED, ...(behind !== undefined && { behind: behind / radius }) } };
        };
        const missesOf = (sizes: readonly number[]): readonly number[] => {
          const { radius, station } = lay(sizes);
          const skin: IHumanLimbSkin = shapeHumanLimb(
            { ...form, stations: stations.map((one, i) => (i === ribs ? station : one)), reach: open }, radii.map((one, i) => (i === ribs ? radius : one)), swellings);
          const cage: Float64Array = sampleSection(skin, place);
          const { direction, slant } = aimHumanBreast(skin, base, breast.width, sizes[3]!);
          const full: Float64Array = projectBust(cage, { ...base, height: sizes[3]!, direction });
          return [
            (spanHumanSkin(full, 0) - chest[0]) / CALLIPER, (spanHumanSkin(full, 90) - chest[1]) / CALLIPER, (tapeHumanSkin(full) - breast.girth) / TOLERANCE,
            slant / SLANT, (tapeHumanSkin(cage) - girths[ribs]!) / CAGE.girth, (spanHumanSkin(cage, 90) - form.stations[ribs]!.ratio * spanHumanSkin(cage, 0)) / CAGE.depth,
          ];
        };
        const across: number = 2 * radii[ribs]! / (1 + own.ratio);
        const from: readonly number[] = [across, across * own.ratio, own.square * SQUARED, height];
        const axis: readonly [number, number] = [AXIS[0] * highest, AXIS[1] * highest];
        const to: readonly number[] = settleHumanSizes(
          missesOf, from, [axis, axis, [HUMAN_SQUARE_LIMITS[0] * SQUARED, HUMAN_SQUARE_LIMITS[1] * SQUARED], [0, highest]], TOGETHER);
        moved = Math.max(...to.map((size, i) => Math.abs(size - from[i]!))) / CALLIPER;
        const { radius, station } = lay(to);
        next.stations[ribs] = { ...next.stations[ribs]!, ratio: station.ratio, square: station.square };
        [next.radii[ribs], next.height] = [radius, to[3]!];
      } else {
        const slope: number = tapeHumanSkin(projectBust(ribSection, moundAt(cut, height + 1))) - drawn;
        next.height = Math.min(highest, Math.max(0, height + (breast.girth - drawn) / Math.max(LEAST, slope)));
      }
    }
    sides.forEach(({ front, behind }, i) => {
      next.stations[i] = {
        ...next.stations[i]!,
        ...(front !== undefined && { front: front / next.radii[i]! }), ...(behind !== undefined && { behind: behind / next.radii[i]! }),
      };
    });
    interpolateIntermediateSections(next.stations);
    const offs: number[] = [moved, ...misses.map(({ off, yields }) => (yields ? 0 : off))];
    // One measure that no skin reaches is the greatest miss of every round, and only the sum tells how near the others came.
    const far: number = offs.reduce((sum, off) => sum + off, 0);
    if (!best || far < best.far) best = { state, misses, far };
    if (Math.max(...offs) <= 0.1) break;
    state = next;
  }
  // One size that two stations ask for is told once, where the skin is farther from it.
  const told: Map<string, IMiss> = new Map();
  for (const one of best!.misses) {
    const key: string = `${one.measure} ${one.asked}`;
    if (one.off > Math.max(1, told.get(key)?.off ?? 0)) told.set(key, one);
  }
  for (const { measure, place, asked, drawn } of told.values()) miss?.(measure, place, asked, drawn);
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
