import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { PLANK_COFFER_BUILD } from "./PLANK_COFFER_BUILD";
import { PLANK_COFFER_COLORS } from "./PLANK_COFFER_COLORS";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

type Affordance = AutoMovieArchetypePlankCoffer.Affordance;
type Dimension = AutoMovieArchetypePlankCoffer.Dimension;
type Model = IAutoMovieModelDeclaration<Affordance, Dimension>;

/** The corners a post stands in. */
const CORNERS = [
  { id: "front-left", x: 1, z: 1 },
  { id: "front-right", x: -1, z: 1 },
  { id: "rear-left", x: 1, z: -1 },
  { id: "rear-right", x: -1, z: -1 },
] as const;

/**
 * A chest of plank courses round a hollow, held by four corner posts, under an
 * overhanging lid hinged along its rear.
 */
export function createPlankCofferArchetype(
  params: AutoMovieArchetypePlankCoffer.IParams,
  seed?: number,
): Model {
  const build = { ...PLANK_COFFER_BUILD, ...params.build };
  const colors = { ...PLANK_COFFER_COLORS, ...params.colors };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const board = scaled<Dimension>(build.board, {
    operator: "min",
    left: width,
    right: depth,
  });
  const bodyWidth = scaled(build.bodyWidth, width);
  const bodyDepth = scaled(build.bodyDepth, depth);
  const between = (size: typeof bodyWidth) =>
    difference<Dimension>(size, scaled(2, board));
  const body = difference<never>(1, build.lid);
  const course = quotient<never>(body, build.courses);
  // The barrels lie in the rear overhang, under the lid and behind the back.
  const barrel = scaled<never>(scaled<never>(0.5, difference<never>(1, build.bodyDepth)), build.barrel);
  const axis = {
    y: difference<Dimension>(scaled(body, height), scaled(barrel, depth)),
    z: scaled<Dimension>(scaled<never>(-1, sum<never>(scaled<never>(0.5, build.bodyDepth), barrel)), depth),
  };
  /** The four boards of one course. */
  const walls = ["plank", "plank-rear", "plank-left", "plank-right"] as const;
  const [plank] = colors.planks;
  const barrels = [
    { id: "hinge-left", side: 1 },
    { id: "hinge-right", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.plankCoffer,
    draw: drawScenicContainer("plankCoffer", params, seed),
    parts: [
      ...walls.map((id, index) =>
        index < 2
          ? boxPart<Dimension>(id, bodyWidth, scaled(course, height), board, plank)
          : boxPart<Dimension>(id, board, scaled(course, height), between(bodyDepth), plank),
      ),
      boxPart<Dimension>(
        "bottom",
        between(bodyWidth),
        board,
        between(bodyDepth),
        plank,
      ),
      ...CORNERS.map(({ id }) =>
        boxPart<Dimension>(
          `post-${id}`,
          board,
          difference(scaled(body, height), board),
          board,
          colors.lid,
        ),
      ),
      boxPart<Dimension>(
        "lid",
        width,
        scaled(build.lid, height),
        depth,
        colors.lid,
      ),
      ...barrels.map(
        ({ id }): Model["parts"][number] => ({
          id,
          shape: {
            type: "cylinder",
            radius: scaled(barrel, depth),
            height: scaled(build.barrelLength, width),
          },
          color: colors.hinges,
          surface: "iron",
        }),
      ),
    ],
    // The courses from the floor up, their colors in turn.
    repeats: [
      {
        parts: walls,
        course: { type: "line", along: "y", align: "min" },
        count: build.courses,
        spacing: scaled(course, height),
        colors: Object.fromEntries(walls.map((id) => [id, colors.planks])),
      },
    ],
    connections: [
      placeAt<Dimension>("plank", { z: scaled(0.5, bodyDepth) }, { y: "min", z: "max" }),
      placeAt<Dimension>("plank-rear", { z: scaled(-0.5, bodyDepth) }, { y: "min", z: "min" }),
      placeAt<Dimension>("plank-left", { x: scaled(0.5, bodyWidth) }, { x: "max", y: "min" }),
      placeAt<Dimension>("plank-right", { x: scaled(-0.5, bodyWidth) }, { x: "min", y: "min" }),
      placeAt<Dimension>("bottom", {}, { y: "min" }),
      ...CORNERS.map(({ id, x, z }) =>
        placeAt<Dimension>(
          `post-${id}`,
          {
            x: scaled(scaled<never>(0.5, x), between(bodyWidth)),
            y: board,
            z: scaled(scaled<never>(0.5, z), between(bodyDepth)),
          },
          {
            x: x === 1 ? "max" : "min",
            y: "min",
            z: z === 1 ? "max" : "min",
          },
        ),
      ),
      placeAt<Dimension>("lid", { y: scaled(body, height) }, { y: "min" }),
      ...barrels.map(({ id, side }) =>
        placeAt<Dimension>(
          id,
          { x: scaled(scaled<never>(0.5, scaled<never>(side, build.barrelsApart)), width), ...axis },
          { y: "center" },
          { z: 90 },
        ),
      ),
    ],
    // Shut or open, the lid lies on the chest or beside it and never in it.
    relations: [{ type: "apart", things: ["lid"], from: walls }],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: null,
          offset: axis,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["lid"],
        rides: null,
        travel: build.opening,
      },
    ],
    sites: touching([
      declareScenicSupport("top", "lid"),
      // The bottom lies between the planks, so only the posts stand on it.
      declareScenicSupport(
        "inside",
        "bottom",
        CORNERS.map(({ id }) => `post-${id}`),
      ),
      {
        id: "lidGrip",
        symmetry: "none",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: scaled(build.lid, height),
        length: width,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
