import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";

/**
 * A pistol's slide, open below over its barrel: the top with the left wall, the
 * right wall before and behind the ejection port, and the breech block that
 * closes the barrel.
 *
 * @param tall The grip's top, where the slide starts.
 */
export function declarePistolSlide(
  tall: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  build: AutoMovieArchetypeHandgun.IBuild,
  color: string,
): Required<
  Pick<IAutoMovieModelDeclaration<never, Dimension>, "parts" | "connections">
> {
  const { slide, barrel, bore } = build;
  const half = scaled<Dimension>(0.5, { dimension: "width" });
  const top = { dimension: "height" } as const;
  // The barrel's top, under the slide's.
  const roof = difference<Dimension>(top, difference<Dimension>(bore, barrel));
  const side = sum<Dimension>(difference<Dimension>(slide.height, bore), barrel);
  const wall = difference<Dimension>(half, barrel);
  const front = sum<Dimension>(slide.face, slide.port);
  return {
    parts: [
      {
        id: "slide",
        color,
        shape: {
          type: "extrusion",
          outer: [
            { x: half, y: top },
            { x: scaled(-1, half), y: top },
            { x: scaled(-1, half), y: roof },
            { x: barrel, y: roof },
            { x: barrel, y: tall },
            { x: half, y: tall },
          ],
          depth: { dimension: "length" },
        },
      },
      boxPart<Dimension>("slide-rear", wall, side, slide.face, color),
      boxPart<Dimension>(
        "slide-fore",
        wall,
        side,
        difference({ dimension: "length" }, front),
        color,
      ),
      boxPart<Dimension>("breech-block", scaled<Dimension>(2, barrel), side, slide.face, color),
    ],
    connections: [
      placeAt<Dimension>("slide", { z: scaled<Dimension>(-1, slide.behind) }, { z: "min" }),
      placeAt<Dimension>(
        "slide-rear",
        { x: scaled(-1, half), y: tall, z: scaled<Dimension>(-1, slide.behind) },
        { x: "min", y: "min", z: "min" },
      ),
      placeAt<Dimension>(
        "slide-fore",
        { x: scaled(-1, half), y: tall, z: sum(scaled<Dimension>(-1, slide.behind), front) },
        { x: "min", y: "min", z: "min" },
      ),
      placeAt<Dimension>(
        "breech-block",
        { y: tall, z: scaled<Dimension>(-1, slide.behind) },
        { y: "min", z: "min" },
      ),
    ],
  };
}

type Dimension = AutoMovieArchetypeHandgun.Dimension;
