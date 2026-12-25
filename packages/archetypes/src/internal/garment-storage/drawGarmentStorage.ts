import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { scaled } from "../authored-measures/scaled";
import { GARMENT_STORAGE_UNITS } from "./GARMENT_STORAGE_UNITS";

type Dimension = AutoMovieArchetypeGarmentStorage.Dimension;

const HANGER_LIMITS = authoredLimits<Dimension>(GARMENT_STORAGE_UNITS, {
  width: "The span of the hanger's arms from tip to tip.",
  height: "The hanger's height from the trouser bar to the top of its hook.",
  thickness: "The depth of the arms along Z.",
  stock: "The height of the arms at their tips and the trouser bar's diameter.",
  hookHeight: "The hook's height above the joint of the arms.",
  hookWire: "The diameter of the bent hook wire.",
  hookRadius: "The radius of the hook's curl at the centre of its wire.",
  mass: "The mass of the hanger with its hook.",
});

const RACK_LIMITS = authoredLimits<Dimension>(GARMENT_STORAGE_UNITS, {
  width: "The rack's outer width over both posts.",
  height: "The rack's height to the top of its posts.",
  depth: "The length of the floor feet along Z.",
  postDiameter: "The diameter of the posts and feet.",
  railDiameter: "The diameter of both rails.",
  lowerRailHeight: "The height of the lower rail's axis above the floor.",
  mass: "The mass of the empty rack.",
});

const HANGER_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { hookHeight: 1, hookRadius: -2, hookWire: -0.5 },
    minimum: 0,
    reason: "The hook's neck and bend fit below its curl.",
  },
  {
    terms: { hookRadius: 1, hookWire: -1 },
    minimum: 0,
    reason: "The curl leaves room for a rail inside it.",
  },
  {
    terms: { height: 1, hookHeight: -1, stock: -2 },
    minimum: 0,
    reason: "The arms fall from their joint to the trouser bar.",
  },
  {
    // The bar ends one stock inside either tip.
    terms: { width: 1, stock: -2 },
    minimum: 0,
    reason: "The trouser bar has a free run between the arm tips.",
  },
];

const RACK_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, postDiameter: -2 },
    minimum: 0,
    reason: "The rail has a free run between both posts.",
  },
  {
    terms: { depth: 1, postDiameter: -2 },
    minimum: 0,
    reason: "The feet reach in front of and behind the posts.",
  },
  {
    terms: { postDiameter: 1, railDiameter: -1 },
    minimum: 0,
    reason: "The rail ends inside the heads of the posts.",
  },
];

/** What ties the sizes of each kind. */
const TIES: Readonly<
  Record<
    AutoMovieArchetypeGarmentStorage.IParams["kind"],
    Pick<IAutoMovieModelDraw<Dimension>, "laws" | "limits" | "constraints">
  >
> = {
  clothesHanger: {
    laws: { shoulderStock: scaled(1.7, { dimension: "stock" }) },
    limits: authoredLimits<Dimension>(GARMENT_STORAGE_UNITS, {
      shoulderStock: "The height of the arms at their joint.",
    }),
    constraints: HANGER_CONSTRAINTS,
  },
  garmentRack: { constraints: RACK_CONSTRAINTS },
};

/** The dimensions of the garment storage family. */
export function drawGarmentStorage(
  params: AutoMovieArchetypeGarmentStorage.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  // Every dimension the author states is fixed, so a dimension of the other
  // kind reaches the chosen kind's limits and is reported.
  const { location: _location, id: _id, kind, ...fixed } = params;
  return {
    family: "garmentStorage",
    units: GARMENT_STORAGE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed,
    ...TIES[kind],
    choices: {
      kind: {
        value: kind,
        options: {
          clothesHanger: { limits: HANGER_LIMITS },
          garmentRack: { limits: RACK_LIMITS },
        },
      },
    },
  };
}
