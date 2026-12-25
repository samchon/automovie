import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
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
  const body = 1 - build.lid;
  const course = body / build.courses;
  // The barrels lie in the rear overhang, under the lid and behind the back.
  const barrel = ((1 - build.bodyDepth) / 2) * build.barrel;
  const axis = {
    y: difference<Dimension>(scaled(body, height), scaled(barrel, depth)),
    z: scaled<Dimension>(-(build.bodyDepth / 2 + barrel), depth),
  };
  const courses = Array.from({ length: build.courses }, (_, index) => ({
    id: `plank-${index}`,
    color: colors.planks[index % colors.planks.length]!,
    y: scaled<Dimension>(course * index, height),
  }));
  const walls = courses.flatMap(({ id }) => [
    id,
    `${id}-rear`,
    `${id}-left`,
    `${id}-right`,
  ]);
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
      ...courses.flatMap(({ id, color }) => [
        ...[id, `${id}-rear`].map((plank) =>
          boxPart<Dimension>(
            plank,
            bodyWidth,
            scaled(course, height),
            board,
            color,
          ),
        ),
        ...[`${id}-left`, `${id}-right`].map((plank) =>
          boxPart<Dimension>(
            plank,
            board,
            scaled(course, height),
            between(bodyDepth),
            color,
          ),
        ),
      ]),
      boxPart<Dimension>(
        "bottom",
        between(bodyWidth),
        board,
        between(bodyDepth),
        colors.planks[0],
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
    connections: [
      ...courses.flatMap(({ id, y }) => [
        placeAt<Dimension>(
          id,
          { y, z: scaled(0.5, bodyDepth) },
          { y: "min", z: "max" },
        ),
        placeAt<Dimension>(
          `${id}-rear`,
          { y, z: scaled(-0.5, bodyDepth) },
          { y: "min", z: "min" },
        ),
        placeAt<Dimension>(
          `${id}-left`,
          { x: scaled(0.5, bodyWidth), y },
          { x: "max", y: "min" },
        ),
        placeAt<Dimension>(
          `${id}-right`,
          { x: scaled(-0.5, bodyWidth), y },
          { x: "min", y: "min" },
        ),
      ]),
      placeAt<Dimension>("bottom", {}, { y: "min" }),
      ...CORNERS.map(({ id, x, z }) =>
        placeAt<Dimension>(
          `post-${id}`,
          {
            x: scaled(x / 2, between(bodyWidth)),
            y: board,
            z: scaled(z / 2, between(bodyDepth)),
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
          { x: scaled((side * build.barrelsApart) / 2, width), ...axis },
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
