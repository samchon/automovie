import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";

/**
 * Every yoke and pack size the animal cannot carry, all of them at once. The
 * sizes are already positive.
 *
 * @param archetype The family the findings name.
 * @param equipment The authored yoke and pack.
 * @param animal The animal's proportions, its height at the withers and its
 *   girth, metres, its neck's length from the root to the poll, and the
 *   neck's pitch above level, degrees.
 */
export function admitQuadrupedEquipmentFit(
  archetype: string,
  equipment: AutoMovieArchetypeQuadrupedEquipment.IParams,
  animal: Readonly<{
    body: AutoMovieArchetypeQuadrupedBody.IBody;
    withers: number;
    girth: number;
    neck: number;
    pitch: number;
  }>,
): IAutoMovieArchetypeError[] {
  const { body, withers, girth, neck, pitch } = animal;
  const errors: IAutoMovieArchetypeError[] = [];
  const bound = (
    side: "least" | "most",
    axis: string,
    value: number,
    limit: number,
    reason: string,
  ): void => {
    if (
      AutoMovieCoreModelCompiler.fits(
        value,
        side === "least" ? { minimum: limit } : { maximum: limit },
      )
    )
      return;
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype,
        axis: `equipment.${axis}`,
        value,
        feasible: {
          kind: "range",
          minimum: side === "least" ? limit : 0,
          maximum: side === "most" ? limit : null,
          unit: "m",
        },
        reason,
        fix: `set ${axis} ${side === "least" ? "no less" : "no more"} than ${limit} m`,
      }),
    );
  };
  const neckRadius: number = sumArchetypeTerms([1, body.neck.radius, withers]);
  const { yoke, pack } = equipment;
  if (yoke !== undefined) {
    bound(
      "least",
      "yoke.width",
      yoke.width,
      sumArchetypeTerms(
        [2, neckRadius],
        [2, yoke.radius],
        [2, yoke.clearance],
      ),
      "the beam spans the neck and its clearance",
    );
    bound("most", "yoke.neckAt", yoke.neckAt, neck, "the beam lies on the neck");
    // The least place along the pitched neck is the one whose forward run
    // holds the beam and its clearance.
    bound(
      "least",
      "yoke.neckAt",
      yoke.neckAt,
      AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: 1, powers: { radius: 1 }, cosines: { pitch: -1 } },
            { factor: 1, powers: { clearance: 1 }, cosines: { pitch: -1 } },
          ],
        },
        { radius: yoke.radius, clearance: yoke.clearance, pitch },
      ),
      "the beam's rear edge would pass behind the neck root",
    );
    bound(
      "most",
      "yoke.hook.radius",
      yoke.hook.radius,
      yoke.radius,
      "the hitch is no thicker than the beam that holds it",
    );
  }
  if (pack !== undefined) {
    const depth: number = sumArchetypeTerms([1, body.section.along, girth]);
    const middle: number = sumArchetypeTerms(
      [1, body.back, withers],
      [-1, depth],
    );
    const trunk: number = sumArchetypeTerms([1, body.lengths.trunk, withers]);
    // The compiler keeps the lesser of the two heights the pads' side allows.
    const side = AutoMovieCoreModelCompiler.draw<"width">({
      family: archetype,
      units: { width: "m" },
      bands: {
        width: {
          minimum: 0,
          maximum: sumArchetypeTerms([2, depth]),
          unit: "m",
          source: "the barrel's depth",
        },
      },
      choices: {
        floor: {
          options: {
            ground: {
              narrows: {
                width: {
                  minimum: 0,
                  maximum: sumArchetypeTerms([2, middle]),
                  unit: "m",
                  source: "the barrel's height above the ground",
                },
              },
            },
          },
        },
      },
    });
    if (!side.success) return [...errors, ...side.errors];
    bound(
      "most",
      "pack.width",
      pack.width,
      side.value.bands.width!.maximum,
      "the pads lie on the barrel's side",
    );
    bound(
      "most",
      "pack.length",
      pack.length,
      sumArchetypeTerms(
        [1, trunk],
        [-2, neckRadius],
        [-2, pack.railRadius],
      ),
      "the pads and their rails fit the trunk behind the neck",
    );
    bound(
      "most",
      "pack.railRadius",
      pack.railRadius,
      sumArchetypeTerms([0.5, pack.thickness]),
      "a rail is no thicker than its pad",
    );
    bound(
      "most",
      "pack.hook.radius",
      pack.hook.radius,
      pack.railRadius,
      "a load hook is no thicker than the rail that holds it",
    );
    bound(
      "most",
      "pack.hook.opening",
      pack.hook.opening,
      sumArchetypeTerms([1, pack.length], [-4, pack.hook.radius]),
      "a load hook's opening fits within the pad's length",
    );
  }
  return errors;
}
