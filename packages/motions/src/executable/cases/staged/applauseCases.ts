import type { AutoMovieHumanSide, IAutoMovieDirectionOpen, IAutoMovieDirections, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FACES } from "./FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { hopping } from "./hopping";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import type { playRows } from "./playRows";
import { promised } from "./promised";
import { swung } from "./swung";

/**
 * Palms that clap or rub each other, fists that pump, and a cheer that dips or hops.
 *
 * All places, degrees and seconds are chosen.
 */
export function applauseCases(): readonly IStagedCase[] {
  return [...claps(), ...cheers(), ...pumps(), ...rubs()];
}

/** One hand waits, both meet where it is struck, and both open again. */
function claps(): readonly IStagedCase[] {
  const low: IClapped = {
    waits: { out: 0.08, up: -0.03, ahead: 0.25, fingers: { x: -0.3, y: 0.7, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
    struck: { out: 0.01, up: -0.01, ahead: 0.25, fingers: { x: -0.3, y: 0.7, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
    opens: { out: 0.08, up: 0.03, ahead: 0.25, fingers: { x: -0.4, y: 1, z: 0.7 }, palm: { x: -1, y: -0.3, z: 0 } },
  };
  const high: IClapped = {
    waits: { ...low.waits, out: 0.1, up: 0.09, fingers: { x: -0.3, y: 1, z: 0.7 } }, struck: { ...low.struck, up: 0.1, fingers: { x: -0.3, y: 1, z: 0.7 } },
    opens: { ...low.opens, out: 0.1, up: 0.14, fingers: { x: -0.4, y: 1, z: 0.5 } },
  };
  // From wide arms, with nothing kind in it.
  const wide: IClapped = {
    waits: { ...low.waits, out: 0.2, up: 0.01, ahead: 0.26, fingers: { x: -0.1, y: 0.7, z: 1 } }, struck: { ...low.struck, up: 0.03, ahead: 0.26 },
    opens: { ...low.opens, out: 0.2, up: 0.08, ahead: 0.26, fingers: { x: -0.1, y: 1, z: 0.7 } },
  };
  const over: IClapped = {
    waits: { ...low.waits, from: "head", out: 0.09, up: 0.3, ahead: 0.05 }, struck: { ...low.struck, from: "head", up: 0.32, ahead: 0.05 }, opens: { ...low.opens, from: "head", out: 0.09, up: 0.33, ahead: 0.05 },
  };
  const clapped = (name: string, striking: AutoMovieHumanSide, { waits, struck, opens }: IClapped, times: swung.ITimes, wears: playRows.IShown): IStagedCase => {
    const under: AutoMovieHumanSide = striking === "left" ? "right" : "left";
    return handCase(`gesture-clap-${name}`, {
      wears, strokes: swung(
        { hands: { [under]: { fingers: FINGERS.flat, at: waits }, [striking]: { fingers: FINGERS.flat, at: opens } } },
        // The striking fingers lie slantwise over the struck ones.
        { hands: { [under]: { at: struck } }, meets: [[`${striking}Palm`, facing(onPart("a", `${under}Palm`)), SLANTED]] }, times,
      ),
    });
  };
  return [
    clapped("polite", "right", low, { arrives: 0.4, count: 5, cycle: 0.45 }, FACES.smile), clapped("enthusiastic", "left", high, { arrives: 0.4, count: 8, cycle: 0.31 }, FACES.grin),
    // One clap for attention.
    clapped("single", "right", high, { arrives: 0.4, count: 1, cycle: 0.35 }, FACES.stern),
    clapped("overhead", "right", over, { arrives: 0.6, count: 5, cycle: 0.45 }, FACES.smile), clapped("slow", "right", wide, { arrives: 0.6, count: 3, cycle: 1.2 }, FACES.sly),
  ];
}

/** Where the struck palm waits and is struck, and where the striking one opens to. */
interface IClapped {
  readonly waits: handAt.IPlace;
  readonly struck: handAt.IPlace;
  readonly opens: handAt.IPlace;
}

/** Both fists are over the head at each pump and lower between, over a dip or a hop. */
function cheers(): readonly IStagedCase[] {
  const fists = (place: handAt.IPlace): handCase.IStroke["hands"] => onSides({ fingers: FINGERS.fist, at: place });
  const up = fists({ out: 0.24, up: 0.51, ahead: 0.07, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } });
  const down = fists({ out: 0.27, up: 0.3, ahead: 0.12, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } });
  const wears: playRows.IShown = { ...FACES.grin, "chest.flexion": -6, "head.flexion": -8 };
  const over = ["left", "right"].map((side) => promised(`the ${side} fist is over the head`, here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${side}Palm`), along: UP }, { least: 0.15 }));
  const flies: number = hopping.airtime(0.08);
  return [
    handCase("gesture-cheer-bouncing", {
      wears, strokes: [
        { arrives: 0.4, hands: up }, { arrives: 0.2, hands: down }, { arrives: 0.18, hands: up }, { arrives: 0.2, hands: down }, { arrives: 0.18, lasts: 0.5, hands: up },
      ],
      also: [dips([[0.7, 0], [0.2, 0.05], [0.18, 0], [0.2, 0.05], [0.18, 0]]), ...over],
    }),
    // The first drop is the crouch that it hops from, and the fists stay up through the hop.
    handCase("gesture-cheer-hopping", {
      wears, stands: () => hopping({ crouches: [0.8, 0.25], sinks: limbs.leg(0.1), pushes: 0.2, apex: 0.08, settles: 0.35 }), also: over,
      strokes: [
        { arrives: 0.5, hands: up }, { arrives: 0.25, hands: down }, { arrives: 0.2, lasts: flies + 0.35, hands: up }, { arrives: 0.25, hands: down }, { arrives: 0.2, lasts: 0.5, hands: up },
      ],
    }),
  ];
}

/** The hips sink by so many metres over the planted feet, at seconds counted from one to the next. */
function dips(rows: readonly [readonly [seconds: number, metres: number], ...(readonly [seconds: number, metres: number])[]]): IAutoMovieStagingGroup {
  const [first, ...others] = rows.map(([arrives, metres]) => ({
    end: onPart("a"), target: shifted(held(onPart("a"), STAGE_START), { y: -metres }), hold: { x: OPEN, z: OPEN }, arrives, stance: UNSTATED,
  }));
  return AutoMovieMotionReach.through({ id: "dips", location: here(), from: STAGE_START, targets: [first!, ...others] });
}

/** A raised fist is pulled down in triumph and driven up again. */
function pumps(): readonly IStagedCase[] {
  const wears: playRows.IShown = { ...FACES.grin, "spine.flexion": 4 };
  const pumped = (name: string, side: AutoMovieHumanSide, raised: handAt.IPlace, pulled: handAt.IPlace): IStagedCase =>
    handCase(`gesture-fist-pump${name}`, { wears, strokes: swung({ hands: { [side]: { fingers: FINGERS.fist, at: raised } } }, { hands: { [side]: { at: pulled } } }, { arrives: 0.4, count: 1, cycle: 0.45, rests: 0.3 }) });
  const raised: handAt.IPlace = { out: 0.19, up: 0.17, ahead: 0.2, fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.3, y: 0, z: -1 } };
  const pulled: handAt.IPlace = { out: 0.21, up: 0, ahead: 0.18, fingers: { x: 0, y: 1, z: 0.35 }, palm: { x: -0.3, y: 0, z: -1 } };
  return [pumped("", "right", raised, pulled), pumped("-overhead", "left", { ...raised, from: "head", out: 0.16, up: 0.43, ahead: 0.05 }, { ...pulled, out: 0.27, up: 0.23 })];
}

/** The palms stay on each other while each slides along the other one. */
function rubs(): readonly IStagedCase[] {
  const chest: IRubbed = { up: 0, ahead: 0.22, fingers: { x: -0.25, y: 0.5, z: 1 } };
  const rubbed = (name: string, over: AutoMovieHumanSide, place: IRubbed, count: number, cycle: number, wears: playRows.IShown): IStagedCase => {
    const under: AutoMovieHumanSide = over === "left" ? "right" : "left";
    const length: number = Math.hypot(place.fingers.x, place.fingers.y, place.fingers.z);
    // Each hand goes half of the slide to either side of the middle, one against the other.
    const slid = (metres: number): Pick<handCase.IStroke, "hands" | "meets"> => ({
      hands: {
        [under]: {
          fingers: FINGERS.flat,
          at: { ...place, out: 0.004 + (metres * place.fingers.x) / length, up: place.up + (metres * place.fingers.y) / length, ahead: place.ahead + (metres * place.fingers.z) / length, palm: { x: -1, y: 0, z: 0 } },
        },
        [over]: { fingers: FINGERS.flat },
      },
      meets: [[`${over}Palm`, shifted(facing(onPart("a", `${under}Palm`)), { z: -2 * metres }), FLAT]],
    });
    return handCase(`gesture-rub-hands-${name}`, {
      wears, strokes: swung(slid(SLIDE / 2), slid(-SLIDE / 2), { arrives: 0.4, count, cycle }),
      also: [promised("the palms stay together", here(), during(at("gesture/stroke0"), at(`gesture/stroke${2 * count}`)),
        { type: "distance", from: onPart("a", `${under}Palm`), to: onPart("a", `${over}Palm`), along: UP }, { least: -0.02, most: 0.02 })],
    });
  };
  return [
    rubbed("low", "left", { ...chest, up: -0.16 }, 4, 0.45, FACES.grin), rubbed("anticipation", "left", chest, 4, 0.45, FACES.grin),
    // Before the mouth, which blows on them.
    rubbed("warmth", "right", { from: "head", up: -0.1, ahead: 0.21, fingers: { x: -0.25, y: 1, z: 0.4 } }, 6, 0.33, FACES.blowing),
    rubbed("scheming", "right", { up: 0.07, ahead: 0.18, fingers: { x: -0.25, y: 1, z: 0.7 } }, 3, 0.9, { ...FACES.sly, "head.flexion": 8 }),
  ];
}

/** The middle of the rubs and where the fingers point. */
interface IRubbed extends Pick<handAt.IPlace, "from" | "fingers"> {
  readonly up: number;
  readonly ahead: number;
}

/** Metres that each hand slides. */
const SLIDE: number = 0.035;

const UP = { x: 0, y: 1, z: 0 };
const OPEN: IAutoMovieDirectionOpen = { type: "open" };

/** Palms lie on each other within ten degrees, and in a clap the hands may cross by forty. */
const TEN = { type: "bounded", least: -10, most: 10 } as const;
const FLAT: IAutoMovieDirections = { turnX: TEN, turnY: TEN, turnZ: TEN };
const SLANTED: IAutoMovieDirections = { ...FLAT, turnY: { type: "bounded", least: -40, most: 40 } };
