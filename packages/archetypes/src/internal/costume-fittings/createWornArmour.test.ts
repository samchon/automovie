import { AutoMovieCorePhysics } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_KINDS } from "./ARMOUR_KINDS";
import { ARMOUR_MODELS } from "./ARMOUR_MODELS";
import { createWornArmour } from "./createWornArmour";

describe("createWornArmour", (): void => {
  test("leaves the neck, face, arms, hem and limb of every read piece open", (): void => {
    for (const kind of ARMOUR_KINDS)
      for (const model of Object.keys(ARMOUR_MODELS[kind])) {
        const piece = createWornArmour(
          [kind],
          { model: model as AutoMovieArchetypeArmour.Model },
          undefined,
        );
        assert.ok(piece.success, `${kind} ${model}`);
        const { height, width, depth } = piece.value.dimensions;
        const shapes = piece.value.shapes().map(
          (shape) => AutoMovieCorePhysics.preparePhysicalShapeNearest(shape),
        );
        const open = (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
          shapes.every(
            (nearest) =>
              nearest(
                {
                  position: { x: 0, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
                a,
                b,
              ).distance > 0,
          );
        const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({
          x: x * width!,
          y: y * height!,
          z: z * depth!,
        });
        const label: string = `${kind} ${model}`;
        switch (kind) {
          case "openHelmet":
          case "closedHelmet":
          case "brimmedHelmet":
            assert.ok(open(at(0, 0, 0), at(0, -1, 0)), `${label} neck`);
            // Only the sallet and the close-helmet that keep their visors cover the face.
            if (kind !== "brimmedHelmet")
              assert.equal(
                open(at(0, -1 / 3, 0), at(0, -1 / 3, 1)),
                model !== "met26508" && model !== "met25388",
                `${label} face`,
              );
            break;
          case "cuirass":
          case "mail":
            assert.ok(open(at(0, -1, 0), at(0, 1, 0)), `${label} neck and hem`);
            assert.ok(
              open(at(-1, 1 / 3, 0), at(1, 1 / 3, 0)),
              `${label} arms`,
            );
            break;
          case "gauntlet":
            assert.ok(open(at(0, 1 / 3, 0), at(0, 1, 0)), `${label} cuff`);
            assert.ok(!open(at(0, -1 / 3, 0), at(0, -1, 0)), `${label} tip`);
            break;
          case "vambrace":
          case "greave":
            assert.ok(open(at(0, -1, 0), at(0, 1, 0)), `${label} limb`);
            break;
        }
      }
  });
});
