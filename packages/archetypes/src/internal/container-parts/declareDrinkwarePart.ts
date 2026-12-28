import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { roundVessel } from "../object-parts/roundVessel";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { DRINKWARE_FORMS } from "../tableware-geometry/DRINKWARE_FORMS";
import { DRINKWARE_MODELS } from "../tableware-geometry/DRINKWARE_MODELS";

type Measure = IObjectPart.Measure;
type Sizes = Readonly<Record<AutoMovieArchetypeDrinkware.PartDimension, Measure>>;

/** A drinking vessel or a bottle, from the outline and the parts of its kind. */
export function declareDrinkwarePart(
  params: AutoMovieArchetypeDrinkware.IPartParams,
  reference: typeof AutoMovieArchetypeDrinkware.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeDrinkware.Kind = params.kind ?? "mug";
  const form = DRINKWARE_FORMS[kind];
  const matter: IObjectPart.Matter =
    params.matter ?? (form.material as "ceramic" | "glass" | "plastic");
  // A kind has only the sizes that its own outline reads.
  const { size, kg } = ownSizes(
    {
      ...reference[kind],
      ...(kind === "beerBottle"
        ? DRINKWARE_MODELS.beerBottle[params.model ?? "oi30416"]
        : {}),
    } as Readonly<Record<AutoMovieArchetypeDrinkware.PartDimension, number>>,
    params,
    [params.matter, params.handle],
  );
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const wall: Measure = size.wall;
  const { outline, stand, held } = outlineOf(form.outline, size, radius);
  const vessel = roundVessel({ outline, wall, floor: wall, matter, held, stand });
  const rim = outline[outline.length - 1]!;
  const lower = outline[held]!;
  const upper = outline[held + 1]!;
  // A tapered wall is held at its middle, where a handle meets it too.
  const waist: Measure = scaled<string>(0.5, sum<string>(lower.radius, upper.radius));
  const middle: Measure = sum<string>(
    stand,
    scaled<string>(0.5, sum<string>(lower.y, upper.y)),
  );
  const thickness: Measure = scaled<string>(0.5, size.handleDiameter);
  const bar =
    form.handle && params.handle === undefined
      ? barHandle("handle", {
          lay: "y+x",
          // The posts begin inside the wall, so they also meet one that leans away.
          at: [difference<string>(waist, wall), middle, 0],
          // The fingers have the whole loop between the two posts.
          length: sum<string>(size.handleLoop, scaled<string>(2, size.handleDiameter)),
          radius: thickness,
          stand: sum<string>(wall, sum<string>(size.handleOpening, thickness)),
          matter,
        })
      : undefined;
  const stem = form.stem ? stemOf(size, matter) : undefined;
  const bodyDrawing =
    outline.length === 2
      ? turnedWall<string>({
          foot: outline[0].radius,
          rim: rim.radius,
          wall,
          height: rim.y,
        })
      : roundedOutlineDrawing(outline, wall);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        body: { ...vessel.pieces.body, drawing: bodyDrawing },
        ...stem?.pieces,
        ...bar?.pieces,
      },
      [
        [/^handleBar$/, ROUND_DRESSES.contouredGrip],
        [/^handlePost/, ROUND_DRESSES.bar],
        [/^foot$/, FIXTURE_DRESSES.disc],
        [/^stem$/, ROUND_DRESSES.bar],
      ],
    ),
    components:
      params.handle === undefined
        ? {}
        : {
            handle: {
              part: params.handle,
              at: [waist, middle, 0],
              turn: BAR_LAYS["y+x"].site,
              sites: { grip: "grip" },
            },
          },
    sites: {
      ...vessel.sites,
      ...(stem?.sites ?? {}),
      body: bodyGrip(
        [0, middle, 0],
        "y-x",
        scaled<string>(0.6, difference<string>(upper.y, lower.y)),
        waist,
        { matter },
      ),
      lip: {
        at: [
          0,
          sum<string>(stand, rim.y),
          difference<string>(rim.radius, scaled<string>(0.5, wall)),
        ],
        surface: { type: "span", length: rim.radius, radius: scaled<string>(0.5, wall) },
        matter,
      },
      ...(bar !== undefined ? { grip: bar.site } : {}),
      ...(form.outline === "shoulder"
        ? {
            neck: bodyGrip(
              [0, difference<string>(size.height, scaled<string>(0.5, size.neckHeight)), 0],
              "y-x",
              size.neckHeight,
              scaled<string>(0.5, size.neckDiameter),
              { matter },
            ),
          }
        : {}),
    },
  });
}

/** The foot and the stem of a wine glass, which stands on the foot. */
function stemOf(
  size: Sizes,
  matter: IObjectPart.Matter,
): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly sites: Record<string, IObjectPart.ISite>;
} {
  const foot: Measure = scaled<string>(0.5, size.baseDiameter);
  const radius: Measure = scaled<string>(0.5, size.stemDiameter);
  const length: Measure = difference<string>(size.stemLength, size.wall);
  const middle: Measure = sum<string>(size.wall, scaled<string>(0.5, length));
  return {
    pieces: {
      foot: rodPiece(foot, size.wall, {
        matter,
        at: [0, scaled<string>(0.5, size.wall), 0],
      }),
      stem: rodPiece(radius, length, { matter, at: [0, middle, 0] }),
    },
    sites: {
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot },
        matter,
      },
      stem: bodyGrip([0, middle, 0], "y-x", length, radius, { matter }),
    },
  };
}

/** The outside of the vessel above its stem, and the stretch of it that a hand holds. */
function outlineOf(
  form: (typeof DRINKWARE_FORMS)[AutoMovieArchetypeDrinkware.Kind]["outline"],
  size: Sizes,
  radius: Measure,
): {
  readonly outline: Parameters<typeof roundVessel>[0]["outline"];
  readonly stand: Measure;
  readonly held: number;
} {
  switch (form) {
    case "straight":
      return {
        outline: [
          { y: 0, radius },
          { y: size.height, radius },
        ],
        stand: 0,
        held: 0,
      };
    case "opening":
      return {
        outline: [
          { y: 0, radius: scaled<string>(0.5, size.floorDiameter) },
          { y: size.height, radius },
        ],
        stand: 0,
        held: 0,
      };
    case "belly": {
      const bowl: Measure = difference<string>(size.height, size.stemLength);
      return {
        outline: [
          { y: 0, radius: scaled<string>(0.5, size.floorDiameter) },
          { y: product<string>(size.belly, bowl), radius },
          { y: bowl, radius: scaled<string>(0.5, size.rimDiameter) },
        ],
        stand: size.stemLength,
        held: 1,
      };
    }
    case "shoulder": {
      const shoulder: Measure = difference<string>(size.height, size.neckHeight);
      const neck: Measure = scaled<string>(0.5, size.neckDiameter);
      return {
        outline: [
          { y: 0, radius },
          { y: product<string>(size.belly, shoulder), radius },
          { y: shoulder, radius: neck },
          { y: size.height, radius: neck },
        ],
        stand: 0,
        held: 0,
      };
    }
  }
}

/** A revolved vessel wall following every station of `outline` and finishing in a rounded lip. */
function roundedOutlineDrawing(
  outline: Parameters<typeof roundVessel>[0]["outline"],
  wall: Measure,
): IObjectPart.IPiece["drawing"] {
  const rim = outline[outline.length - 1]!;
  const lip: Measure = scaled<string>(0.5, wall);
  const up: Measure = difference<string>(rim.y, lip);
  const cut: number = 1 - Math.SQRT1_2;
  const high: Measure = difference<string>(rim.y, scaled<string>(cut, lip));
  const inner: Measure = difference<string>(rim.radius, wall);
  const side = outline.slice(0, -1).map(({ y, radius }) => ({ x: radius, y }));
  return Sketch.revolve<string>([
    ...side,
    { x: rim.radius, y: up },
    { x: difference<string>(rim.radius, scaled<string>(cut, lip)), y: high },
    { x: difference<string>(rim.radius, lip), y: rim.y },
    { x: sum<string>(inner, scaled<string>(cut, lip)), y: high },
    { x: inner, y: up },
    ...side.map(({ x, y }) => ({ x: difference<string>(x, wall), y })).reverse(),
    side[0]!,
  ]);
}
