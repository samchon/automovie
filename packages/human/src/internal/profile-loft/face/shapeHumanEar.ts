import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { IAutoMovieHumanEar } from "@automovie/interface";

import { smoothHumanShare } from "../limb/smoothHumanShare";
import { HUMAN_EAR_FORM } from "./HUMAN_EAR_FORM";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanHead } from "./IHumanHead";

/**
 * Shape the auricle of one person's left ear by its length, its breadth and its
 * protrusion. The auricle is a plate that swings out from the head as a door
 * does: its breadth along the head and its protrusion are the two sides of that
 * angle. On the plate the concha is a bowl with an upright wall, and the helix
 * is a tube on the edge.
 */
export function shapeHumanEar(
  { tragion, side }: Pick<IHumanHead, "tragion" | "side">,
  { length, breadth, protrusion, plateThickness, helixWidth, lobuleLength, conchaLength, conchaBreadth, conchaDepth, scaphaWidth, antihelixWidth, attachmentDrop }: IAutoMovieHumanEar,
): IHumanEar {
  const form = HUMAN_EAR_FORM;
  const wide: number = Math.hypot(breadth, protrusion);
  const [sin, cos]: [number, number] = [protrusion / wide, breadth / wide];
  const lean: number = form.lean * Math.PI / 180;
  const place: IHumanEar["place"] = ([back, up, out]) => {
    const [behind, left]: [number, number] = [
      back * cos - out * sin,
      back * sin + out * cos,
    ];
    return V.add(tragion, [
      left,
      up * Math.cos(lean) - behind * Math.sin(lean),
      -up * Math.sin(lean) - behind * Math.cos(lean),
    ]);
  };
  const ray = (turn: number): readonly [number, number] =>
    [
      wide / 2 * Math.sin(2 * Math.PI * turn),
      -length / 2 * Math.cos(2 * Math.PI * turn),
    ];

  // The outline has the measured length and breadth, whatever its waves are.
  const ends = (
    ring: IRing,
  ): readonly [low: number, high: number, far: number] => {
    const points: readonly (readonly [number, number])[] = Array.from(
      { length: PLACES },
      (_, i) => {
        const [back, up] = ray(i / PLACES);
        return [round(ring, i / PLACES) * back, round(ring, i / PLACES) * up];
      },
    );
    return [
      Math.min(...points.map(([, up]) => up)),
      Math.max(...points.map(([, up]) => up)),
      Math.max(...points.map(([back]) => back)),
    ];
  };
  const [low, high, far] = ends(form.edge.reach);
  const tall: number = length / (high - low);
  const middle: readonly [number, number] = [
    form.middle * wide,
    form.from * length - tall * low,
  ];
  const across: number = (form.breadth * wide - middle[0]) / far;
  const outer = (turn: number): readonly [number, number] => {
    const [back, up] = ray(turn);
    const reach: number = round(form.edge.reach, turn);
    return [middle[0] + reach * back * across, middle[1] + reach * up * tall];
  };

  // The concha has its own measures where they were taken. The intertragic notch is its lowest place.
  const [bottom, top, wall] = ends(form.rim.reach);
  const upright: number = conchaLength === undefined
    ? tall
    : conchaLength / (top - bottom);
  const broad: number = conchaBreadth === undefined
    ? across
    : (conchaBreadth - middle[0]) / wall;
  const notch: number = lobuleLength === undefined
    ? middle[1] + tall * bottom
    : form.from * length + lobuleLength;
  const inner = (turn: number): readonly [number, number] => {
    const [back, up] = ray(turn);
    const reach: number = round(form.rim.reach, turn);
    return [
      middle[0] + reach * back * broad,
      notch + (reach * up - bottom) * upright,
    ];
  };
  const deep: number = conchaDepth === undefined
    ? 1
    : conchaDepth / (wide * (round(form.rim.height, BACK) - round(form.foot.height, BACK)));
  const sunk = (turn: number, height: number): number => {
    const above: number = round(form.rim.height, turn);
    return wide * (above + deep * (height - above));
  };
  // The furrow lies between the antihelix and the helix.
  const [[own], [end]] = [inner(BACK), outer(BACK)];
  const furrow: number = antihelixWidth === undefined || scaphaWidth === undefined
    ? 1
    : (antihelixWidth + scaphaWidth / 2) / ((end - own) * round(form.furrow.reach, BACK));
  const thickness: number = plateThickness ?? form.thickness * wide;
  const tube: number = helixWidth ?? form.helix * wide;
  const between = (turn: number, share: number): readonly [number, number] => {
    const [[a, b], [c, d]] = [inner(turn), outer(turn)];
    return [a + share * (c - a), b + share * (d - b)];
  };

  /** Height of the furrow. The tail of the helix runs out over the lobule, which has no furrow before its edge. */
  const lowest = (turn: number): number => {
    const [edge, bottom]: readonly [number, number] = [
      round(form.edge.height, turn),
      round(form.furrow.height, turn),
    ];
    const share: number = smoothHumanShare((turn - form.tail.turn) / form.tail.ease + 0.5) *
      smoothHumanShare((form.root.lobule - turn) / form.root.ease + 0.5);
    return wide * (edge + share * (Math.min(edge, bottom) - edge));
  };

  const head: IHumanEar["head"] = (back, up) => {
    let out: number = 0;
    for (let i: number = 0; i < ROUNDS; ++i) {
      const [left, height, ahead] = place([back, up, out]);
      out += (side(height, ahead) - left) * cos;
    }
    return out;
  };
  // The crus starts on the rim in front and ends on the floor.
  const [fromBack, fromUp]: readonly [number, number] = inner(form.crus.turn);
  const [toBack, toUp]: readonly [number, number] = [
    middle[0] + form.crus.back * wide,
    middle[1] + form.crus.up * wide,
  ];
  const crus: IHumanEar["crus"] = (back, up) => {
    const [x, y]: readonly [number, number] = [
      toBack - fromBack,
      toUp - fromUp,
    ];
    const share: number = Math.min(
      1,
      Math.max(0, ((back - fromBack) * x + (up - fromUp) * y) / (x * x + y * y)),
    );
    const off: number = Math.hypot(back - fromBack - share * x, up - fromUp - share * y) /
      (form.crus.breadth *
      wide);
    return deep * form.crus.height * wide * Math.exp(-(off * off));
  };
  /** The front edge comes free where the measured attachment ends. */
  const free: number = attachmentDrop === undefined
    ? form.root.helix
    : (Array.from({ length: PLACES }, (_, i) => 0.5 + i / PLACES / 2).find((
      turn,
    ) => outer(turn)[1] < (form.from + 1) * length - attachmentDrop) ?? form.root.helix);
  return {
    crus,
    middle: [...middle, sunk(0, form.floor)],
    foot: (turn) => {
      const [back, up] = inner(turn);
      const share: number = round(form.foot.reach, turn);
      return [middle[0] + share * (back - middle[0]), middle[1] + share * (up - middle[1]), sunk(turn, round(form.foot.height, turn))];
    },
    rim: (turn) => [...inner(turn), wide * round(form.rim.height, turn)],
    furrow: (turn) => {
      // The furrow ends before the helix, which rises from it.
      const [[a, b], [c, d]] = [inner(turn), outer(turn)];
      const most: number = Math.max(0, 1 - BESIDE * tube / Math.hypot(c - a, d - b));
      return [...between(turn, Math.min(most, furrow * round(form.furrow.reach, turn))), lowest(turn)];
    },
    edge: (turn) => [...outer(turn), wide * round(form.edge.height, turn)],
    behind: (turn) => [...between(turn, round(form.behind.reach, turn)), wide * round(form.furrow.height, turn) - thickness * round(form.behind.depth, turn)],
    rooted: (turn) => smoothHumanShare((turn - free) / form.root.ease + 0.5) * smoothHumanShare((form.root.lobule - turn) / form.root.ease + 0.5),
    mound: (turn) => smoothHumanShare((turn - free) / form.root.mound),
    helix: tube,
    narrow: form.narrow,
    head, place,
  };
}

/** A closed line round the ear: its mean and its waves of one, two and more turns. */
interface IRing {
  readonly mean: number;
  readonly waves: readonly (readonly [cosine: number, sine: number])[];
  /** Named places at which the line leaves its waves: the turn, how far and over which part of a turn. */
  readonly swellings?: Readonly<Record<string, { readonly at: number; readonly height: number; readonly wide: number }>>;
}
/** Turns at which a line's ends are looked for. */
const PLACES: number = 120;
/** Rounds in which the skin of the head is found along the way out of the plate. */
const ROUNDS: number = 10;
/** Way from the edge to the furrow in breadths of the helix, at least. */
const BESIDE: number = 1.6;

/** Turn of the back of the ear, where breadths of its lines are measured. */
const BACK: number = 0.25;

/** Value of a closed line at a turn. */
function round({ mean, waves, swellings }: IRing, turn: number): number {
  const wave: number = waves.reduce((sum, [cosine, sine], i) => {
    const angle: number = 2 * Math.PI * (i + 1) * turn;
    return sum + cosine * Math.cos(angle) + sine * Math.sin(angle);
  }, mean);
  return Object.values(swellings ?? {}).reduce((sum, { at, height, wide }) => {
    const away: number = turn - at - Math.round(turn - at);
    return sum + height * Math.exp(-((away / wide) ** 2));
  }, wave);
}
