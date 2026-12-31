import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanFigure } from "./IHumanFigure";
import type { IRestingFace } from "./IRestingFace";
import { figurePart } from "./figurePart";
import { hullPoints } from "./hullPoints";
import { rectangle } from "./rectangle";
import { restingFace } from "./restingFace";

/**
 * The surfaces under one foot: the sole from heel to ball, its back edge, and the toes.
 *
 * A foot that rolls stands on its heel, then on both, then on its toes. So heel and toes
 * have a site each, on the two parts that turn about the ball. The toes lie in the plane
 * of the sole when they are straight.
 *
 * @reference Pressure over 83 % of the length and 27 % of the width of a foot in level
 *   walking: PMC4029865, taken from a secondary report and not read.
 */
export function footSites(
  solids: IHumanFigure["solids"],
  side: "left" | "right",
): readonly IAutoMovieRigSite[] {
  const foot: IHumanFigure["solids"][number] = figurePart(
    solids,
    `${side}Foot`,
  );
  const toes: IHumanFigure["solids"][number] = figurePart(
    solids,
    `${side}Toes`,
  );
  const joint: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    toes.carrier.origin,
    foot.carrier.origin,
  );
  const points: readonly IAutoMovieVector3[] = hullPoints(foot);
  const { frame, width, length }: IRestingFace = restingFace(
    points,
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 },
  );
  const inSole: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(
    frame,
  );

  const front: readonly IAutoMovieVector3[] = hullPoints(toes).map((point) =>
    inSole(AutoMovieGeometryVector3.add(point, joint)),
  );
  const tip: number = Math.max(...front.map(({ z }) => z));
  const heel: number = Math.min(...points.map((point) => inSole(point).z));
  const [left, right] = [
    Math.min(...front.map(({ x }) => x)),
    Math.max(...front.map(({ x }) => x)),
  ];
  const begin: number = inSole(joint).z;
  const middle: number = (begin + tip) / 2;
  const half: number = (tip - begin) / 2;

  const margin: number = (1 - PRESSED_LENGTH) / 2 * (tip - heel);
  const [first, last] = [heel + margin, tip - margin];
  const place = AutoMovieGeometryRigidTransform.prepareCompose(frame);
  const at = (x: number, z: number): IAutoMovieRigidTransform => place({
    position: { x, y: 0, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const pressed = (
    wide: number,
    from: number,
    to: number,
  ): readonly IAutoMovieVector3[] =>
    rectangle(PRESSED_WIDTH * wide, from, to).map(({ x, z }) => ({
      x,
      y: 0,
      z,
    }));
  const line = (wide: number): readonly IAutoMovieVector3[] => [
    { x: -wide / 2, y: 0, z: 0 },
    { x: wide / 2, y: 0, z: 0 },
  ];
  const pads: IAutoMovieRigidTransform = at((left + right) / 2, middle);
  const { SITES, SKIN } = AutoMovieHumanRigIds;
  return [
    {
      id: SITES[`${side}Sole`],
      material: SKIN,
      on: { type: "link", id: foot.carrier.bone, frame },
      surface: {
        type: "patch",
        outline: rectangle(width, -length / 2, length / 2),
      },
      habit: pressed(
        width,
        Math.max(first, -length / 2),
        Math.min(last, length / 2),
      ),
    },
    {
      id: SITES[`${side}Heel`],
      material: SKIN,
      on: { type: "link", id: foot.carrier.bone, frame: at(0, -length / 2) },
      surface: { type: "line", points: line(width), closed: false, radius: 0 },
      habit: line(PRESSED_WIDTH * width),
    },
    {
      id: SITES[`${side}ToePads`],
      material: SKIN,
      on: {
        type: "link",
        id: toes.carrier.bone,
        frame: { ...pads, position: AutoMovieGeometryVector3.subtract(pads.position, joint) },
      },
      surface: { type: "patch", outline: rectangle(right - left, -half, half) },
      habit: pressed(right - left, -half, last - middle),
    },
  ];
}

/** Share of the width of a foot that the weight presses in level walking. */
const PRESSED_WIDTH: number = 0.27;

/** Share of its length. Where it begins was not read, so it is assumed to lie in the middle. */
const PRESSED_LENGTH: number = 0.83;
