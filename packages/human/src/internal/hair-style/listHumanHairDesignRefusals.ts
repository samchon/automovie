import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanHairPart,
  IAutoMovieHumanHairRope,
  IAutoMovieHumanHairTie,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

/**
 * List what keeps a style given as data from being grown, in field order.
 *
 * @param design Style.
 * @returns One sentence a fault, none for a style that can be grown.
 */
export function listHumanHairDesignRefusals(design: IAutoMovieHumanHairDesign): string[] {
  const findings: string[] = [];
  const { parts, locks, ties, hem, loose }: IAutoMovieHumanHairDesign = design;
  const within = (path: string, value: number, least: number, most: number): void => {
    if (!(value >= least && value <= most)) findings.push(`hair.style.${path} ${value} is outside ${least} to ${most}.`);
  };
  const over = (path: string, value: number): void => {
    if (!(value > 0 && value < Infinity)) findings.push(`hair.style.${path} ${value} is not over zero.`);
  };
  const aim = (path: string, point: IAutoMovieHumanScalpPoint): void => {
    within(`${path}.bearing`, point.bearing, -180, 180);
    within(`${path}.elevation`, point.elevation, -90, 90);
  };
  const bind = (path: string, rope: IAutoMovieHumanHairRope | null): void => {
    if (rope === null) return;
    if (!(Number.isInteger(rope.strands) && rope.strands >= 1 && rope.strands <= 9))
      findings.push(`hair.style.${path}.strands ${rope.strands} is not a count from 1 to 9.`);
    over(`${path}.thickness`, rope.thickness);
    over(`${path}.pitch`, rope.pitch);
  };
  const name = (path: string, items: readonly { readonly name: string }[]): void =>
    items.forEach((item, i: number): void => {
      if (items.findIndex((other): boolean => other.name === item.name) !== i)
        findings.push(`hair.style.${path}[${i}].name "${item.name}" is taken.`);
    });

  name("parts", parts);
  parts.forEach(({ points }: IAutoMovieHumanHairPart, i: number): void => {
    if (points.length < 2) findings.push(`hair.style.parts[${i}].points needs two points for a line.`);
    points.forEach((point, j: number): void => aim(`parts[${i}].points[${j}]`, point));
  });
  if (locks.length === 0) findings.push("hair.style.locks has no lock to lead the hair.");
  name("locks", locks);
  locks.forEach((lock: IAutoMovieHumanHairLock, i: number): void => {
    const at: string = `locks[${i}]`;
    aim(`${at}.root`, lock.root);
    lock.path.forEach((point, j: number): void => {
      aim(`${at}.path[${j}]`, point);
      within(`${at}.path[${j}].off`, point.off, 0, FAR);
    });
    within(`${at}.length`, lock.length, 0, MOST);
    within(`${at}.rise`, lock.rise, 0, 90);
    within(`${at}.hold`, lock.hold, 0, 1);
    within(`${at}.turn`, lock.turn, -360, 360);
    over(`${at}.width`, lock.width);
    within(`${at}.gather`, lock.gather, 0, 1);
    within(`${at}.stagger`, lock.stagger, 0, 1);
    within(`${at}.weight`, lock.weight, 0, 1);
    bind(`${at}.rope`, lock.rope);
    if (lock.tie !== null && !ties.some((tie: IAutoMovieHumanHairTie): boolean => tie.name === lock.tie))
      findings.push(`hair.style.${at}.tie "${lock.tie}" names no tie.`);
    if (lock.row && lock.path.length === 0) findings.push(`hair.style.${at}.path is empty, and a row runs along it.`);
  });
  name("ties", ties);
  ties.forEach((tie: IAutoMovieHumanHairTie, i: number): void => {
    aim(`ties[${i}].place`, tie.place);
    within(`ties[${i}].off`, tie.off, 0, FAR);
    over(`ties[${i}].radius`, tie.radius);
    over(`ties[${i}].tail`, tie.tail);
    bind(`ties[${i}].rope`, tie.rope);
    if (tie.bun !== null) over(`ties[${i}].bun`, tie.bun);
  });
  if (hem !== null) {
    over("hem.front", hem.front);
    over("hem.back", hem.back);
  }
  within("loose", loose, 0, 1);
  return findings;
}

/** Farthest that hair is led off the skin, millimetres. */
const FAR: number = 500;

/** Most lengths of the hair that one lock may be long. */
const MOST: number = 4;
