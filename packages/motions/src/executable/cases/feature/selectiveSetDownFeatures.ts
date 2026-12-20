import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeTable } from "@automovie/archetypes";

import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSelectiveSetDown } from "../../../templates/interaction/handling/AutoMovieMotionHumanSelectiveSetDown";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * One hand gathers two small blocks from a table, rests only the selected one on
 * the mark and keeps the other.
 */
export function selectiveSetDownFeatures(): readonly IMotionFeatureCase[] {
  const table = AutoMovieArchetypeTable.create({ location: { file: "packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts", line: 17, column: 50 }, kind: "dining" });
  const top: number = table.affordances.find((a) => a.id === "top")!.frame
    .translation.y;
  // Just ahead of the right hand.
  const z: number = 0.45;
  const selected: IAutoMovieMotionHumanProp = block("selected", {
    x: -0.2,
    y: top,
    z,
  });
  const retained: IAutoMovieMotionHumanProp = block("retained", {
    x: -0.3,
    y: top,
    z,
  });
  const staged = AutoMovieMotionHumanSelectiveSetDown.stage({
    id: "selectiveSetDown/sort",
    location: { file: "packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts", line: 34, column: 5 },
    performer: "a",
    hand: "right",
    selected: { prop: "selected", grip: "grip" },
    retained: { prop: "retained", grip: "grip" },
    table: { prop: "table", face: "top", mark: { x: -0.05, y: 0, z: 0 } },
  });
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "selectiveSetDown/sort",
  });
  const site = (prop: string): IMotionFeaturePoint => ({
    type: "site",
    prop,
    site: "grip",
  });
  const start: IMotionFeatureCase.IFilm = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return [
    {
      name: "handling-selective-set-down",
      location: { file: "packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts", line: 57, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "table",
          location: { file: "packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts", line: 62, column: 11 },
          subject: table,
          frame: { position: { x: -0.4, y: 0, z: 0.7 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        }),
        selected,
        retained,
      ],
      composition: staged,
      promises: [
        {
          type: "order",
          instants: [
            at("retainedGrip"),
            at("selectedGrip"),
            at("settled"),
            at("release"),
          ],
        },
        // The selected block rests on the table once let go; the other leaves it.
        {
          type: "travel",
          point: site("selected"),
          from: at("settled"),
          to: end,
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: site("selected"),
          from: start,
          to: at("settled"),
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          type: "travel",
          point: site("retained"),
          from: start,
          to: end,
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    },
  ];
}

/** A small wooden block with a precision grip over its top. */
function block(
  subject: string,
  at: { x: number; y: number; z: number },
): IAutoMovieMotionHumanProp {
  const size = { x: 0.03, y: 0.02, z: 0.03 };
  return {
    subject,
    frame: { position: at, rotation: AutoMovieGeometryQuaternion.identity() },
    points: {},
    affordances: [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: size.y / 2, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: size.x, length: size.z },
      ),
    ],
    shapes: [
      {
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: size.y / 2, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        kind: "box",
        halfExtents: { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
      },
    ],
  };
}
