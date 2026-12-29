import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanHairPart,
  IAutoMovieHumanHairRope,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import { settleHumanValue } from "../appearance-model/settleHumanValue";
import { designHumanHair } from "../hair-catalogue/designHumanHair";

/**
 * Turn a style given as data into one that can be grown, and name what was changed.
 *
 * A number outside its range takes the nearest one inside. What leads nowhere is
 * left out: a part of one point, a tie that no name stands for, a row without a
 * way. A style without a lock lets the hair hang from its follicles.
 *
 * @param design Authored style. It is not written.
 * @param findings Takes one finding a change, in field order.
 */
export function settleHumanHairDesign(
  design: IAutoMovieHumanHairDesign,
  findings: IHumanAppearanceFinding[],
): IAutoMovieHumanHairDesign {
  const { ties: authored }: IAutoMovieHumanHairDesign = design;
  const note = (path: string, reason: string): void => {
    findings.push({ path: `hair.style.${path}`, reason });
  };
  const over = (path: string, value: number, least: number): number => {
    if (value > 0 && value < Infinity) return value;
    const drawn: number = value > 0 ? HUGE : least;
    note(path, `${value} is not a size over zero, and ${drawn} is drawn.`);
    return drawn;
  };
  const aim = <Point extends { bearing: number; elevation: number; off?: number }>(
    path: string,
    point: Point,
  ): Point =>
    settleHumanFields<{ bearing: number; elevation: number; off?: number }>(
      `hair.style.${path}`,
      point,
      { bearing: [-180, 180], elevation: [-90, 90], off: [0, FAR] },
      findings,
    ) as Point;
  const bind = (
    path: string,
    rope: IAutoMovieHumanHairRope | null,
  ): IAutoMovieHumanHairRope | null => {
    if (rope === null) return null;
    const strands: number = Math.min(
      9,
      Math.max(1, Math.round(rope.strands) || 1),
    );
    if (strands !== rope.strands)
      note(`${path}.strands`, `${rope.strands} is not a count from 1 to 9, and ${strands} are drawn.`);
    return {
      ...rope,
      strands,
      thickness: over(`${path}.thickness`, rope.thickness, 1),
      pitch: over(`${path}.pitch`, rope.pitch, 10),
    };
  };
  const name = (
    path: string,
    items: readonly { readonly name: string }[],
  ): void => {
    const seen: Set<string> = new Set();
    items.forEach(({ name }, i: number): void => {
      if (seen.has(name))
        note(`${path}[${i}].name`, `"${name}" is taken. Both are drawn, and the name means the first.`);
      else seen.add(name);
    });
  };

  name("parts", design.parts);
  const parts: IAutoMovieHumanHairPart[] = design.parts.map((
    part,
    i: number,
  ): IAutoMovieHumanHairPart => ({
    ...part, points: part.points.map((point, j: number) => aim(`parts[${i}].points[${j}]`, point)),
  })).filter(({ points }: IAutoMovieHumanHairPart, i: number): boolean => {
    if (points.length < 2)
      note(`parts[${i}].points`, "A line needs two points. The part is left out.");
    return points.length >= 2;
  });
  name("locks", design.locks);
  const named: Set<string> = new Set(authored.map(({ name }): string => name));
  const locks: IAutoMovieHumanHairLock[] = design.locks.map((
    lock,
    i: number,
  ): IAutoMovieHumanHairLock => {
    const at: string = `locks[${i}]`;
    const tied: boolean = lock.tie === null || named.has(lock.tie);
    if (!tied)
      note(`${at}.tie`, `"${lock.tie}" names no tie. The lock falls free.`);
    const led: boolean = !lock.row || lock.path.length > 0;
    if (!led)
      note(`${at}.path`, "A row runs along its path, which is empty. A free lock is drawn.");
    return {
      ...settleHumanFields(`hair.style.${at}`, lock, {
        length: [0, MOST], rise: [0, 90], hold: [0, 1], turn: [-360, 360],
        gather: [0, 1], stagger: [0, 1], weight: [0, 1],
      }, findings),
      root: aim(`${at}.root`, lock.root),
      path: lock.path.map((point, j: number) => aim(`${at}.path[${j}]`, point)),
      width: over(`${at}.width`, lock.width, 1),
      rope: bind(`${at}.rope`, lock.rope),
      tie: tied ? lock.tie : null,
      row: lock.row && led,
    };
  });
  if (locks.length === 0)
    note("locks", "No lock leads the hair. It hangs from its follicles.");
  name("ties", authored);
  const ties: IAutoMovieHumanHairTie[] = authored.map(
    (tie, i: number): IAutoMovieHumanHairTie => {
      const at: string = `ties[${i}]`;
      return {
        ...settleHumanFields(`hair.style.${at}`, tie, { off: [0, FAR] }, findings),
        place: aim(`${at}.place`, tie.place),
        radius: over(`${at}.radius`, tie.radius, 1),
        tail: over(`${at}.tail`, tie.tail, 1),
        rope: bind(`${at}.rope`, tie.rope),
        bun: tie.bun === null ? null : over(`${at}.bun`, tie.bun, 1),
      };
    },
  );
  return {
    ...design,
    parts,
    locks: locks.length === 0 ? [...HANGING.locks] : locks,
    ties,
    hem: design.hem === null
      ? null
      : {
          front: over("hem.front", design.hem.front, 0.01),
          back: over("hem.back", design.hem.back, 0.01),
        },
    loose: settleHumanValue("hair.style.loose", design.loose, 0, 1, findings),
  };
}

/** Hair that nothing leads. */
const HANGING: IAutoMovieHumanHairDesign = designHumanHair({
  locks: [["hang", [180, 80], []]],
});

/** Farthest that hair is led off the skin, millimetres. */
const FAR: number = 500;

/** Most lengths of the hair that one lock may be long. */
const MOST: number = 4;

/** Size that stands for an endless one, millimetres. */
const HUGE: number = 1000;
