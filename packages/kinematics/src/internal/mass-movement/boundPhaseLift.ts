import type { ILevelContact } from "./ILevelContact";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPhase } from "./ILevelPhase";
import type { IMassSpan } from "./IMassSpan";
import { boundContactLift } from "./boundContactLift";
import { controlPolynomial } from "./controlPolynomial";
import { cutCurveNumbers } from "./cutCurveNumbers";
import { cutLevelCurve } from "./cutLevelCurve";
import { findSlide } from "./findSlide";

/**
 * Bound the upward force that all contacts of a phase can give over a span, newtons.
 *
 * It has no end where one of them can hold on or push down, or where a hold acts.
 *
 * @returns One bound for the whole span, or one for each of its four control numbers where a
 *   stated force changes.
 */
export function boundPhaseLift(
  { contacts, holds }: Pick<ILevelPhase, "contacts" | "holds">,
  span: IMassSpan,
  turn: ILevelFrame,
): readonly Bound[] {
  if (holds.length) return [[-Infinity, Infinity]];
  const length: number = span.end - span.begin;
  const bounds: readonly (readonly Bound[])[] = contacts.map(
    (contact: ILevelContact) => {
      const { normal, force, load, slid } = contact;
      const slide = findSlide(slid, span);
      const tilts: readonly number[] | null = slide && normal
        ? controlPolynomial(cutLevelCurve(slide.against, span, turn).y, length, DEGREE).map(
            (one) => normal.y + slide.friction * one,
          )
        : null;
      const forces: readonly (number | null)[] = load && force !== null
        ? controlPolynomial(cutCurveNumbers(load, span)[0]!, length, DEGREE)
        : [force];
      return forces.map((one) =>
        boundContactLift(
          { ...contact, force: one },
          tilts && [Math.min(...tilts), Math.max(...tilts)],
        ),
      );
    },
  );
  return Array.from(
    { length: Math.max(1, ...bounds.map((own) => own.length)) },
    (_, control): Bound =>
      bounds.reduce(
        ([least, most]: Bound, own): Bound => {
          const [low, high]: Bound = (own[control] ?? own[0])!;
          return [least + low, most + high];
        },
        [0, 0],
      ),
  );
}

/** Degree of a curve. */
const DEGREE: number = 3;

type Bound = readonly [least: number, most: number];
