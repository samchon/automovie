import type { AutoMovieArchetypeCart } from "../../support/AutoMovieArchetypeCart";
import { AutoMovieArchetypeCarriage } from "../../support/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeChariot } from "../../support/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart } from "../../support/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeRickshaw } from "../../support/AutoMovieArchetypeRickshaw";
import { CART_BANDS } from "../../wheeled-carriages/CART_BANDS";
import { CART_BETWEEN_HUBS } from "../../wheeled-carriages/CART_BETWEEN_HUBS";
import { CART_LIMITS } from "../../wheeled-carriages/CART_LIMITS";
import { CART_MODELS } from "../../wheeled-carriages/CART_MODELS";
import { CART_MODEL_LIMITS } from "../../wheeled-carriages/CART_MODEL_LIMITS";
import { CART_REFERENCE } from "../../wheeled-carriages/CART_REFERENCE";
import type { ICartFigures } from "../../wheeled-carriages/ICartFigures";
import type { ICartModels } from "../../wheeled-carriages/ICartModels";
import { addCartTerms } from "../../wheeled-carriages/addCartTerms";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { readCartAnimal } from "../../wheeled-carriages/readCartAnimal";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { middled } from "../mechanism/middled";
import { CART_STOCK } from "./CART_STOCK";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartPlan } from "./ICartPlan";
import type { ICartStand } from "./ICartStand";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartBed } from "./cartBed";
import { cartBench } from "./cartBench";
import { cartCabin } from "./cartCabin";
import { cartChest } from "./cartChest";
import { cartFramePole } from "./cartFramePole";
import { cartHandShafts } from "./cartHandShafts";
import { cartHarnessShafts } from "./cartHarnessShafts";
import { cartOnOneAxle } from "./cartOnOneAxle";
import { cartOnTwoAxles } from "./cartOnTwoAxles";
import { cartPlatform } from "./cartPlatform";
import { cartPole } from "./cartPole";

type Rows = Readonly<Record<string, ICartFigures>>;

/** The named reference for each carrier with a catalogue. */
const REFERENCE_MODEL: Readonly<Partial<Record<AutoMovieArchetypeCart.Kind, AutoMovieArchetypeCart.Model>>> = {
  cart: "multiUse",
  rickshaw: "edo90360001",
  chariot: "carter122",
  carriage: "minerStevens",
};

/** The parts and the published sizes of a kind of carrier, with those of its model. */
export function planNamedCart(params: AutoMovieArchetypeCart.INamedPartParams, paint: CartPaint): ICartPlan {
  const { kind } = params;
  const model: AutoMovieArchetypeCart.Model | "specimen" | undefined = "model" in params ? params.model : undefined;
  const catalogue: Readonly<ICartModels> = CART_MODELS;
  const rows: Rows = measured(kind, (catalogue.figures[kind] ?? {}) as Rows);
  const multiUseHorse = CART_MODELS.ranges.multiUse.withersHeight;
  const horseHeight =
    params.kind === "cart" && params.animal !== undefined
      ? readCartAnimal(params.animal, "harness").withersHeight
      : undefined;
  const fitsMultiUse: boolean =
    params.kind === "cart" &&
    params.clearance === undefined &&
    (typeof horseHeight !== "number" ||
      (horseHeight >= multiUseHorse.minimum && horseHeight <= multiUseHorse.maximum));
  const selected =
    model ?? (kind === "cart" ? (fitsMultiUse ? "multiUse" : "dennettGig") : REFERENCE_MODEL[kind]);
  const listed: ICartFigures = selected === "specimen" || selected === undefined ? {} : rows[selected] ?? {};
  const { clearance, ...bands } = middled<AutoMovieArchetypeCart.Dimension>(CART_BANDS[kind]);
  const multiUse = kind === "cart" && selected === "multiUse";
  const { outfits, sizes = {} } = build(params, clearance, multiUse, paint);
  const shaft = params.kind === "cart" ? params.shaft : undefined;
  const reference = { ...CART_REFERENCE[kind], ...bands, ...listed, ...sizes };
  // A horse cart's floor ends at the single tree. Only a hood has clearance over the bench.
  if (kind === "cart") delete reference.footRoom;
  if (params.kind === "rickshaw" && params.hood === undefined) delete reference.hoodRoom;
  return {
    outfits,
    sizes: reference,
    ...(selected === undefined && shaft === undefined ? {} : {
      choices: {
        ...(selected === undefined ? {} : {
          model: {
            value: selected,
            options: Object.fromEntries([...Object.keys(rows), "specimen"].map((key) => [key, {}])),
          },
        }),
        ...(shaft === undefined ? {} : {
          shaft: {
            value: shaft,
            options: multiUse
              ? Object.fromEntries(Object.keys(CART_MODELS.shafts.multiUse).map((key) => [key, {}]))
              : {},
          },
        }),
      },
    }),
    limits: {
      ...CART_LIMITS[kind],
      ...(reference.withersHeight !== undefined && multiUse
        ? CART_MODELS.ranges.multiUse
        : {}),
      ...(model === undefined || model === "specimen" ? {} : CART_MODEL_LIMITS[model]),
    },
    read: Object.values(rows).flatMap((row) => Object.keys(row) as AutoMovieArchetypeCart.Dimension[]),
  };
}

function build(
  params: AutoMovieArchetypeCart.INamedPartParams,
  clearance: PartMeasure | undefined,
  multiUse: boolean,
  paint: CartPaint,
): Pick<ICartPlan, "outfits"> & Partial<Pick<ICartPlan, "sizes">> {
  const { spokes } = params;
  const stock = (own: ICartWheelStock = CART_STOCK): ICartWheelStock => ({
    ...own,
    ...params.materials,
  });
  switch (params.kind) {
    case "cart": {
      const { animal: horse, measurements: _, ...reference } = AutoMovieArchetypeHorseCart.REFERENCE;
      const stand: ICartStand = cartBench(
        {
          half: CART_BETWEEN_HUBS,
          cushion: addCartTerms([1, CART_BETWEEN_HUBS], [-1, { cushionInset: 1 }]),
          front: { singleTreeAhead: 1 },
          dash: true,
          back: false,
        },
        paint,
      );
      // Read shafts come at their own length, unless the author keeps a room behind the animal.
      const shafts: Rows | undefined =
        multiUse ? CART_MODELS.shafts.multiUse : undefined;
      const read: ICartFigures =
        shafts === undefined || (params.model === undefined && params.shaft === undefined && params.clearance !== undefined)
          ? {}
          : shafts[params.shaft ?? "in89"] ?? {};
      const given: boolean = params.shaftLength !== undefined || read.shaftLength !== undefined;
      return {
        outfits: [
          cartOnOneAxle(stand, { track: 1 }, spokes ?? 12, stock(), paint),
          cartHarnessShafts(stand.corner, given ? "shaftLength" : "clearance", paint),
        ],
        sizes: {
          ...reference,
          ...read,
          ...(given || clearance === undefined ? {} : { clearance }),
          ...readCartAnimal(params.animal ?? horse, "harness"),
        },
      };
    }
    case "rickshaw": {
      const { measurements: _, ...reference } = AutoMovieArchetypeRickshaw.REFERENCE;
      const stand: ICartStand = cartBench(
        {
          half: { seatWidth: 0.5 },
          cushion: { seatWidth: 0.5 },
          front: { seatAhead: 1, footRoom: 1 },
          dash: false,
          back: true,
          ...(params.hood === undefined ? {} : { hood: params.hood }),
        },
        paint,
      );
      return {
        outfits: [
          // The width runs over the tyres, and the length from their rear to the shafts' tips.
          cartOnOneAxle(stand, { width: 1, wheelWidth: -1 }, spokes ?? 12, stock(), paint),
          cartHandShafts(stand, measureCartTerms({ length: 1, wheelDiameter: -0.5 }), paint),
        ],
        sizes: reference,
      };
    }
    case "chariot": {
      const animal: AutoMovieArchetypeCart.IAnimal | undefined =
        params.animal ?? (params.tongueHeight === undefined ? AutoMovieArchetypeChariot.REFERENCE.animal : undefined);
      const { yokeHeight } = readCartAnimal(animal, "pole");
      return {
        outfits: [
          cartOnOneAxle(
            cartPlatform(paint),
            { track: 1 },
            spokes ?? 6,
            // It weighs less than an iron axle alone.
            stock({ tyre: "leather", axle: "ash" }),
            paint,
          ),
          cartPole(yokeHeight !== undefined, paint),
        ],
        sizes: yokeHeight === undefined ? {} : { yokeHeight, tongueHeight: yokeHeight },
      };
    }
    case "limber":
      return {
        outfits: [
          cartOnOneAxle(cartChest(true, paint), { track: 1 }, spokes ?? 14, stock(), paint),
          cartFramePole(paint),
        ],
      };
    case "wagon":
      return {
        outfits: [
          cartOnTwoAxles(
            cartBed(2, paint),
            [spokes ?? 12, spokes ?? 14],
            stock({ tyre: "steel", axle: "wroughtIron" }),
            paint,
          ),
        ],
      };
    case "carriage": {
      const { measurements: _, ...reference } = AutoMovieArchetypeCarriage.REFERENCE;
      const outfit: ICartOutfit = cartCabin([spokes ?? 12, spokes ?? 12], stock(), paint);
      return { outfits: [outfit], sizes: reference };
    }
  }
}

/** The read models of a kind, each with what the reference measures where its source is silent. */
function measured(kind: AutoMovieArchetypeCart.INamedPartParams["kind"], rows: Rows): Rows {
  const measures: Readonly<Partial<Record<AutoMovieArchetypeCart.Kind, Rows>>> = {
    cart: AutoMovieArchetypeHorseCart.REFERENCE.measurements,
    rickshaw: AutoMovieArchetypeRickshaw.REFERENCE.measurements,
    carriage: AutoMovieArchetypeCarriage.REFERENCE.measurements,
  };
  return Object.fromEntries(
    Object.entries(rows).map(([name, row]) => {
      const own: ICartFigures | undefined = measures[kind]?.[name];
      return [name, own === undefined ? row : { ...own, ...row }];
    }),
  );
}
