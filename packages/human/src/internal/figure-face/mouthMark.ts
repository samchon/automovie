import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceFrame } from "./IFaceFrame";
import type { IFaceKey } from "./IFaceKey";
import type { IFaceMark } from "./IFaceMark";
import { bandMesh } from "./bandMesh";
import { follow } from "./follow";
import { strokeColumns } from "./strokeColumns";

/**
 * Draw the mouth as a line between the lips that opens into a filled lens.
 *
 * The line keeps its width round the opening, so parting lips never thin it. Each corner moves by
 * the weights of its own side. A closed mouth stays closed whatever the jaw does, since
 * `mouthClose` takes its share of every opening. All lengths are shares of the drawn head.
 *
 * Own: those shares are a convention of the drawing that was measured on nobody, except the ways
 * of the jaw.
 */
export function mouthMark({ size, eyes, mouth }: IFaceFrame): IFaceMark {
  const line: number = LINE * size.y;
  /** A full smile raises the corners at most to one width of the line below the resting eyes. */
  const smile: number = Math.max(0, Math.min(
    SMILE * size.y,
    Math.min(eyes.left.y, eyes.right.y) - EYE_HEIGHT * size.y - mouth.y - 3 * line,
  ));
  const sides: readonly IFaceKey[] = (["Left", "Right"] as const).flatMap((named): readonly IFaceKey[] => {
    const own = (u: number): number => u === 0 ? 0.5 : (u > 0) === (named === "Left") ? 1 : 0;
    const drawn = (change: IChange): readonly IFaceColumn[] => columnsOf((u) => own(u) === 0 ? {} : change);
    return [
      { name: `smile.${named}`, columns: drawn({ corner: smile, wider: PULL * size.x }), factors: [follow(`mouthSmile${named}`)] },
      { name: `frown.${named}`, columns: drawn({ corner: -FROWN * size.y }), factors: [follow(`mouthFrown${named}`)] },
      { name: `stretch.${named}`, columns: drawn({ wider: STRETCH * size.x }), factors: [follow(`mouthStretch${named}`)] },
      { name: `press.${named}`, columns: columnsOf((u) => ({ thinner: PRESS * own(u) })), factors: [follow(`mouthPress${named}`)] },
      {
        name: `lower.${named}`, columns: columnsOf((u) => ({ lower: PART * size.y * own(u) })),
        factors: [follow(`mouthLowerDown${named}`), follow("mouthClose", 0, 1)],
      },
      {
        name: `upper.${named}`, columns: columnsOf((u) => ({ upper: PART * size.y * own(u) })),
        factors: [follow(`mouthUpperUp${named}`), follow("mouthClose", 0, 1)],
      },
    ];
  });
  const opening: number = OPEN * size.y;
  return {
    id: "face.mouth", site: mouth, material: "ink",
    mesh: bandMesh(columnsOf(() => ({})), HEIGHT * size.z, DEPTH * size.z, [
      ...sides,
      {
        // The jaw takes the lower lip down, so the middle of the opening sinks by a quarter of it.
        name: "open",
        columns: columnsOf(() => ({ lower: opening / 2, upper: opening / 2, down: opening / 4 })),
        factors: [follow("jawOpen"), follow("mouthClose", 0, 1)],
      },
      { name: "jaw.left", columns: columnsOf(() => ({ aside: ASIDE * size.x })), factors: [follow("jawLeft")] },
      { name: "jaw.right", columns: columnsOf(() => ({ aside: -ASIDE * size.x })), factors: [follow("jawRight")] },
      { name: "jaw.ahead", columns: columnsOf(() => ({})), ahead: AHEAD * size.z, factors: [follow("jawForward")] },
    ]),
  };

  function columnsOf(changeOf: (u: number) => IChange): readonly IFaceColumn[] {
    const along: readonly number[] = Array.from({ length: COLUMNS }, (_, i) => (2 * i) / (COLUMNS - 1) - 1);
    const changes: readonly IChange[] = along.map(changeOf);
    const stroke: readonly IFaceColumn[] = strokeColumns(
      along.map((u, i): readonly [number, number] => [
        u * (WIDTH * size.x + (changes[i]!.wider ?? 0)) + (changes[i]!.aside ?? 0),
        u * u * (changes[i]!.corner ?? 0) - (changes[i]!.down ?? 0),
      ]),
      changes.map(({ thinner }) => line * (1 - (thinner ?? 0))),
    );
    return stroke.map(({ low, high }, i): IFaceColumn => {
      const round: number = Math.sqrt(1 - along[i]! * along[i]!);
      return {
        low: [low[0], low[1] - round * (changes[i]!.lower ?? 0)],
        high: [high[0], high[1] + round * (changes[i]!.upper ?? 0)],
      };
    });
  }
}

/** What one shape of the mouth has other than the mouth at rest. */
interface IChange {
  /** Rise of the corner, metres. */
  readonly corner?: number;

  /** Length added to the half of the mouth, metres. */
  readonly wider?: number;

  /** Share of the width of the line that is lost. */
  readonly thinner?: number;

  /** Way of the lower lip down at the middle, metres. */
  readonly lower?: number;

  /** Way of the upper lip up at the middle, metres. */
  readonly upper?: number;

  /** Way of the whole mouth down, metres. */
  readonly down?: number;

  /** Way of the whole mouth to the left of the person, metres. */
  readonly aside?: number;
}

/** Cuts along the mouth. */
const COLUMNS: number = 17;

/** Half the length of the resting mouth. */
const WIDTH: number = 0.19;

/** Half the width of the line. */
const LINE: number = 0.015;

/** Share of its width that pressed lips lose. */
const PRESS: number = 7 / 15;

/** Greatest rise of a smiling corner and what it adds to its half of the mouth. */
const SMILE: number = 0.17;
const PULL: number = 0.065;

/** Way of a sad corner down. */
const FROWN: number = 0.13;

/** What a stretched corner adds to its half of the mouth. */
const STRETCH: number = 0.07;

/** Height of the opening of a dropped jaw. */
const OPEN: number = 0.22;

/** Way of each lip that parts from the other one while the jaw rests. */
const PART: number = 0.045;

/** Half the height of the drawn eye, below which a smile ends. */
const EYE_HEIGHT: number = 0.082;

/**
 * Derived: greatest way of the jaw to a side and ahead, 10.35 mm on a head 149 mm broad and 8 mm
 * on one 193 mm long, the means of `HUMAN_HEAD_ANATOMY_FACE` over both sexes.
 */
const ASIDE: number = 0.069;
const AHEAD: number = 0.041;

/** Height over the head and thickness of the mark. */
const HEIGHT: number = 0.04;
const DEPTH: number = 0.02;
