import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeLaceUpShoe } from "../../props/AutoMovieArchetypeLaceUpShoe";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";

/** Construct a finite shoe and the material around its lace openings. */
export function createLaceUpShoeArchetype(
  params: AutoMovieArchetypeLaceUpShoe.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<AutoMovieArchetypeLaceUpShoe.Affordance, AutoMovieArchetypeLaceUpShoe.Dimension> {
  const errors: AutoMovieArchetypeRefusal[] = [];
  const draw = new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLaceUpShoe.Dimension>(
    "laceUpShoe",
    { width: "m", length: "m" },
    seed,
    params,
    errors,
  );
  const { length, width } = draw.dimensions({
    length: AutoMovieArchetypeBand.metres(0.27, 0.31, "Coarse stage shoe footprint", true),
    width: AutoMovieArchetypeBand.metres(0.104, 0.126, "Coarse stage shoe footprint", true),
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);

  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeLaceUpShoe.Affordance, AutoMovieArchetypeLaceUpShoe.Dimension>({
    id: params.id,
    name: "lace-up practice shoe",
    material: "composite",
    acoustic: "soft",
    draw,
  });
  const xScale = width / 0.115;
  const zScale = length / 0.29;
  function position(x: number, y: number, z: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.create(x * xScale, y, z * zScale);
  }
  function shoeBox(
    id: string,
    size: readonly [number, number, number],
    centre: readonly [number, number, number],
    color: string,
  ): void {
    builder.box(id, position(...size), position(...centre), { color });
  }
  const upper = "#304b65";
  const outsole = [
    [-0.042, -0.145], [0.042, -0.145], [0.052, -0.113], [0.0575, 0.071],
    [0.038, 0.145], [-0.038, 0.145], [-0.0575, 0.071], [-0.052, -0.113],
  ] as const;
  builder.convex(
    "sole",
    outsole.flatMap(([x, z]) => [position(x, 0, z), position(x, 0.014, z)]),
    undefined,
    { color: "#171d25", surface: "sole" },
  );
  builder.convex("toe-upper", [
    ...([-1, 1] as const).flatMap((sign) => [
      position(sign * 0.033, 0.014, 0.137),
      position(sign * 0.033, 0.031, 0.137),
      position(sign * 0.050, 0.014, 0.082),
      position(sign * 0.050, 0.046, 0.082),
      position(sign * 0.049, 0.014, 0.030),
      position(sign * 0.049, 0.059, 0.030),
    ]),
  ], undefined, { color: upper });
  shoeBox("heel-counter", [0.085, 0.048, 0.012], [0, 0.038, -0.126], upper);
  shoeBox("tongue", [0.036, 0.007, 0.077], [0, 0.0635, -0.0065], "#58738e");

  const y = 0.070;
  const aperture = 0.003;
  const metal = 0.001;
  const segments = 12;
  // The chord's closest point to the centre, less the wall radius, is the bore.
  const ringRadius = (aperture + metal) / Math.cos(Math.PI / segments);
  for (const [side, direction, site] of [
    ["left", 1, "laceLeft"], ["right", -1, "laceRight"],
  ] as const) {
    shoeBox(`${side}-quarter`, [0.014, 0.046, 0.156], [direction * 0.045, 0.037, -0.045], upper);
    shoeBox(`${side}-lace-rail`, [0.010, 0.012, 0.062], [direction * 0.045, 0.064, -0.0075], upper);
    for (const [row, z] of [-0.024, -0.0075, 0.009].entries()) {
      const centre = position(direction * 0.025, y, z);
      const prefix = `${side}-eyelet-${row + 1}`;
      const inner = Math.abs(centre.x) + ringRadius - metal / 2;
      const outer = 0.045 * xScale;
      builder.box(
        `${prefix}-tab`,
        AutoMovieEngineVector3.create(outer - inner, 0.003, 0.010),
        AutoMovieEngineVector3.create(direction * (inner + outer) / 2, y, centre.z),
        { color: upper },
      );
      function ringPoint(index: number): IAutoMovieVector3 {
        const angle = (2 * Math.PI * index) / segments;
        return AutoMovieEngineVector3.create(
          centre.x + ringRadius * Math.cos(angle),
          y,
          centre.z + ringRadius * Math.sin(angle),
        );
      }
      for (let segment = 0; segment < segments; ++segment)
        builder.rod(`${prefix}-${segment}`, metal, ringPoint(segment), ringPoint(segment + 1), {
          round: true,
          color: "#ced8df",
          surface: "steel",
        });
      if (row === 0)
        builder.affordance({
          id: site,
          kind: "circular-aperture",
          frame: AutoMovieArchetypeFrame.upright({ ...centre, y: y + metal }),
          extent: null,
          radius: aperture,
        });
    }
  }
  return { success: true, value: builder.build(0.24) };
}
