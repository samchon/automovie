import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { DRESS_GLOVE_UNITS } from "./DRESS_GLOVE_UNITS";

type Dimension = AutoMovieArchetypeDressGlove.Dimension;
type Affordance = AutoMovieArchetypeDressGlove.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = WornAmount<Dimension>;

const LOOKS: Readonly<
  Record<AutoMovieArchetypeDressGlove.Kind, { color: string }>
> = {
  leather: { color: "#4a3426" },
  knit: { color: "#5b6b7a" },
  medical: { color: "#8fb8e0" },
};

/**
 * A glove standing on its open cuff, palm toward `+Z`, the thumb lateral:
 * `+X` for a left glove.
 */
export function createDressGloveArchetype(
  params: AutoMovieArchetypeDressGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, side, ...fixed } = params;
  const handLength = wornSize("handLength");
  const palmWidth = wornSize("palmWidth");
  const cuffLength = wornSize("cuffLength");
  const thickness = wornSize("thickness");
  const look = LOOKS[kind];
  const lateral: 1 | -1 = side === "left" ? 1 : -1;
  // A finger is an eighth of the palm's width across on each side of its axis.
  const finger = wornScale(0.125, palmWidth);
  const stall = wornSub(finger, wornScale(0.5, thickness));
  const palmHalf = wornScale(0.5, palmWidth);
  const palmDeep = wornScale(0.125, palmWidth);
  const palmTop = wornAdd(cuffLength, wornScale(0.5, handLength));
  const middle = wornScale(0.5, handLength);
  const index = wornSub(middle, finger);
  const ring = wornSub(middle, finger);
  const little = wornSub(middle, wornScale(3, finger));
  const section = (y: Amount) => ({
    y,
    radius: { x: palmHalf, z: palmDeep },
    segments: 16,
  });
  const hole = (y: Amount) => ({
    y,
    radius: {
      x: wornSub(palmHalf, thickness),
      z: wornSub(palmDeep, thickness),
    },
    segments: 16,
  });
  const digits = [
    { digit: 1, x: wornScale(3 * lateral, finger), length: index, name: "index" },
    { digit: 2, x: wornScale(lateral, finger), length: middle, name: "middle" },
    { digit: 3, x: wornScale(-lateral, finger), length: ring, name: "ring" },
    { digit: 4, x: wornScale(-3 * lateral, finger), length: little, name: "little" },
  ] as const;
  const thumbRoot = {
    x: wornScale(lateral, palmHalf),
    y: wornAdd(cuffLength, wornScale(0.125, handLength)),
  };
  const thumbTip = {
    x: wornScale(lateral, wornAdd(palmHalf, wornScale(2, finger))),
    y: wornSub(palmTop, finger),
  };
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "cuff",
      shape: {
        type: "loft",
        closed: true,
        outer: [section(0), section(cuffLength)],
        inner: [hole(0), hole(cuffLength)],
      },
      color: look.color,
      surface: "fabric",
    },
    {
      id: "palm",
      shape: { type: "loft", outer: [section(cuffLength), section(palmTop)] },
      color: look.color,
      surface: "fabric",
    },
    ...digits.map(
      ({ digit, x, length }): Node<IAutoMovieModelElement> => ({
        id: `digit${digit + 1}`,
        shape: {
          type: "strut",
          radius: stall,
          round: true,
          from: { part: null, offset: { x, y: palmTop } },
          to: { part: null, offset: { x, y: wornAdd(palmTop, length) } },
        },
        color: look.color,
        surface: "fabric",
      }),
    ),
    {
      id: "digit1",
      shape: {
        type: "strut",
        radius: stall,
        round: true,
        from: { part: null, offset: thumbRoot },
        to: { part: null, offset: thumbTip },
      },
      color: look.color,
      surface: "fabric",
    },
  ];
  const tipSite = (
    id: "indexTipPull" | "middleTipPull",
    part: string,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "half",
    at: {
      part,
      align: { y: "max" },
      axes: "model",
      facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
    },
    grip: "precision",
    aperture: wornScale(2, stall),
  });
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "wear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: cuffLength },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "cuffOpening",
      kind: "circular-aperture",
      at: {
        part: null,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      radius: wornSub(palmDeep, thickness),
    },
    {
      id: "cuffPull",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { z: palmDeep },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
    },
    tipSite("indexTipPull", "digit2"),
    tipSite("middleTipPull", "digit3"),
  ];
  return {
    type: "model",
    location,
    id: id ?? "dressGlove",
    name: "glove",
    draw: {
      family: "dressGlove",
      units: DRESS_GLOVE_UNITS,
      seed,
      fixed,
      limits: {
        handLength: wornLimit("m", "A glove covers a hand's length."),
        palmWidth: wornLimit("m", "A glove covers a palm's width."),
        cuffLength: wornLimit("m", "A cuff has a length."),
        thickness: wornLimit("m", "A glove wall has a thickness."),
        mass: wornLimit("kg", "A weighed glove."),
      },
      constraints: [
        {
          terms: { palmWidth: 1, thickness: -16 },
          minimum: 0,
          reason: "A finger stall is wider than its wall.",
        },
        {
          terms: { handLength: 0.5, palmWidth: -0.375 },
          minimum: 0,
          reason: "The little finger has a length.",
        },
      ],
    },
    parts,
    stands: true,
    sites,
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
