import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { pocketOutline } from "../device-parts/pocketOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { WALLET_UNITS } from "./WALLET_UNITS";

type Dimension = AutoMovieArchetypeWallet.Dimension;

/** Nominal length and thickness of an ID-1 bank card, metres. */
const CARD = { length: 0.0856, thickness: 0.00076 } as const;

/** Authored share of the closed thickness that the spine's hide takes. */
const HIDE: number = 0.12;

/** Authored share of a leaf's width that the card pocket spans. */
const POCKET: number = 0.84;

/** Authored share of the wallet's width that a pocket's side wall takes. */
const WALL: number = 0.02;

/** Authored share of the closed thickness that the card pocket opens. */
const CARD_GAP: number = 0.05;

/** Lays a plate drawn upright level, its outline's `+Y` toward `+Z`. */
const LEVEL = { x: 90 } as const;

/**
 * A bi-fold wallet lying on its lower leaf, its spine on `-X`. The lower leaf is
 * an outer hide and a liner with the bill compartment between them, and a card
 * pocket lies on the liner. Both open toward `+Z`.
 */
export function createWalletArchetype(
  params: AutoMovieArchetypeWallet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWallet.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const foldTravel = quantity<Dimension>("foldTravel");
  const openAngle = params.openAngle ?? 0;

  const hide = scaled(HIDE, thickness);
  const leafWidth = difference(width, hide);
  const leafX = scaled(0.5, hide);
  const hingeX = difference(hide, scaled(0.5, width));
  const wall = scaled(WALL, width);
  const pocketWidth = scaled(POCKET, leafWidth);
  const pocketHeight = scaled(0.6, height);
  const pocketZ = scaled(-0.1, height);
  const leaf = roundedOutline(leafWidth, height, scaled(0.05, height));
  /** Middle height of a layer, as a share of the closed thickness. */
  const level = (
    share: number,
    z: IAutoMovieModelDeclaration.IBind<number, Dimension> = 0,
  ) => ({
    x: leafX,
    y: scaled(share, thickness),
    z,
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wallet",
    name: "bi-fold wallet",
    draw: authoredDraw<Dimension>("wallet", WALLET_UNITS, params, seed, [
      {
        terms: { width: POCKET - 2 * WALL, thickness: -POCKET * HIDE },
        minimum: CARD.length,
        reason: "A bank card lies across the card pocket.",
      },
      {
        terms: { thickness: CARD_GAP },
        minimum: CARD.thickness,
        reason: "A bank card slides into the card pocket.",
      },
      {
        terms: { foldTravel: 1 },
        minimum: openAngle,
        reason: "The wallet lies open no wider than its fold allows.",
      },
    ]),
    stands: true,
    parts: [
      extrudedPart("lowerLeaf", leaf, scaled(0.18, thickness), "#5a3a22"),
      extrudedPart(
        "billHem",
        pocketOutline(leafWidth, height, wall),
        scaled(0.09, thickness),
        "#4a2f1b",
      ),
      extrudedPart("liner", leaf, scaled(0.18, thickness), "#6b4729"),
      extrudedPart(
        "cardHem",
        pocketOutline(pocketWidth, pocketHeight, wall),
        scaled(CARD_GAP, thickness),
        "#4a2f1b",
      ),
      extrudedPart(
        "cardPocket",
        roundedOutline(pocketWidth, pocketHeight, wall),
        scaled(0.05, thickness),
        "#7a5231",
      ),
      extrudedPart("upperLeaf", leaf, scaled(0.45, thickness), "#5a3a22"),
      bevelledBlock(
        "spineHide",
        { x: hide, y: thickness, z: height },
        scaled(0.2, hide),
        "#52341e",
      ),
    ],
    connections: [
      placeAt("lowerLeaf", level(0.09), undefined, LEVEL),
      placeAt("billHem", level(0.225), undefined, LEVEL),
      placeAt("liner", level(0.36), undefined, LEVEL),
      placeAt("cardHem", level(0.475, pocketZ), undefined, LEVEL),
      placeAt("cardPocket", level(0.525, pocketZ), undefined, LEVEL),
      placeAt(
        "upperLeaf",
        { x: hingeX, y: scaled(0.55, thickness) },
        { x: "min", z: "max" },
        { ...LEVEL, y: openAngle },
      ),
      placeAt(
        "spineHide",
        { x: hingeX, y: scaled(0.5, thickness) },
        { x: "max" },
        { z: openAngle / 2 },
      ),
    ],
    joints: [
      {
        id: "foldHinge",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: hingeX, y: scaled(0.55, thickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: openAngle === 0 ? foldTravel : difference(foldTravel, openAngle),
        ...(openAngle === 0 ? {} : { reverse: openAngle }),
        carries: ["upperLeaf"],
        rides: null,
      },
      {
        id: "spineTurn",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: hingeX, y: scaled(0.5, thickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        follows: { type: "ratio", id: "foldHinge", ratio: 0.5 },
        carries: ["spineHide"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "spine",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "spineHide",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: "spineTurn",
        grip: "precision",
        aperture: thickness,
        length: height,
      },
      {
        id: "flapLeft",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { x: scaled(0.5, width), y: scaled(0.225, thickness) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: scaled(0.45, thickness),
        length: height,
      },
      {
        id: "flapRight",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "upperLeaf",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        rides: "foldHinge",
        grip: "precision",
        aperture: scaled(0.45, thickness),
        length: height,
      },
      {
        id: "billSlot",
        kind: "socket",
        at: {
          part: null,
          offset: level(0.225, scaled(0.5, height)),
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "cardSlot",
        kind: "socket",
        at: {
          part: null,
          offset: level(0.475, sum(pocketZ, scaled(0.5, pocketHeight))),
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "leather" },
  };
}
