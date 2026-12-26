import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { raiseHumanBust } from "../../profile-loft/limb/raiseHumanBust";
import { roundHumanSection } from "../../profile-loft/limb/roundHumanSection";
import { readHumanBustPointWidth } from "./readHumanBustPointWidth";

/** Half the breadth and half the depth of the ribs, and how far the breasts stand out of them, in millimetres. */
const [ACROSS, AHEAD, OUT]: readonly [number, number, number] = [136, 95, 45];

test.each([-0.02, 0, 0.02, 0.05, 0.1])("the width between breasts is the same on ribs with corners of %s", (square): void => {
  const round: ReturnType<typeof roundHumanSection> = roundHumanSection(square);
  for (const direction of [40, 46, 52]) {
    const radius = (degrees: number): number => {
      const turn: number = degrees * Math.PI / 180;
      return raiseHumanBust(round(Math.cos(turn) / ACROSS, Math.sin(turn) / AHEAD, 1 - Math.cos(4 * turn)),
        { place: 2, half: 34.5, fold: 0.24, upper: 0.48, height: OUT, direction }, degrees, 0);
    };
    const points: IAutoMovieVector3[] = Array.from({ length: 180 }, (_, i) => {
      const turn: number = 2 * i * Math.PI / 180;
      return { x: radius(2 * i) * Math.cos(turn), y: 0, z: radius(2 * i) * Math.sin(turn) };
    });
    const chords: [number, number][] = points.map((_, i) => [i, (i + 1) % points.length]);
    const width: number | string = readHumanBustPointWidth({ points, chords }, "female", "none");
    const drawn: number = 2 * radius(direction) * Math.cos(direction * Math.PI / 180);
    assert.ok(typeof width === "number" && Math.abs(width - drawn) < 1, `${width} for ${drawn} at ${direction} degrees and ${square}`);
  }
});
