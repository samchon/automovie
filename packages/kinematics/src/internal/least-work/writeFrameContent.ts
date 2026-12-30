import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyImage } from "./IBodyImage";
import type { IContent } from "./IContent";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import { mapDirection } from "./mapDirection";
import { standingFrame } from "./standingFrame";
import { writeSurfaceContent } from "./writeSurfaceContent";

/**
 * Write a frame that a statement names: what stands in the frame of the problem, and what
 * moves in the link that carries it. `false` when the problem does not hold what it reads.
 *
 * A frame of the base is read before any correction and one with a delay before these
 * seconds, so no curve here tells them. Matter that
 * moves by its own mechanics has no curve either.
 */
export function writeFrameContent(
  content: IContent,
  view: IProblemView,
  frame: IAutoMovieResolvedFrame,
): boolean {
  const { props: { staging, schedule }, frame: own, image, names } = view;
  const { hand, side, bodies } = image;
  const { inverse, multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const conjugate = (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => multiply(
    multiply(side, rotation),
    inverse(side),
  );
  const stands: IAutoMovieRigidTransform | null = standingFrame(staging, frame);
  if (stands !== null) {
    const local: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(own)(
      stands,
    );
    content.text("stands");
    content.place(mapDirection(hand, side, local.position));
    content.attitude(conjugate(local.rotation));
    return frame.type !== "fixed" ||
      frame.site < 0 ||
      writeSurfaceContent(content, image, staging.bodies[frame.body]!.rig, frame.site);
  }

  if (frame.type === "loose") return false;
  if (frame.type === "fixed") {
    const { body, link, site, transform } = frame;
    const named: IProblemNames | undefined = names.get(body);
    const number: number | undefined = named?.links.get(link);
    if (named === undefined || number === undefined) return false;
    const { turns, origins }: IBodyImage = bodies.get(body)!;
    content.text("fixed", named.place, number);
    content.place(
      AutoMovieGeometryVector3.add(
        origins[link]!,
        mapDirection(hand, turns[link]!, transform.position),
      ),
    );
    content.attitude(
      multiply(multiply(turns[link]!, transform.rotation), inverse(side)),
    );
    return site < 0 ||
      writeSurfaceContent(content, image, staging.bodies[body]!.rig, site);
  }

  const { rule } = frame;
  content.text(rule.type);
  if (frame.statements.length > 0) return false;
  switch (rule.type) {
    case "offset":
      content.place(mapDirection(hand, side, rule.by.position));
      content.attitude(conjugate(rule.by.rotation));
      break;
    case "carried":
    case "aligned":
      break;
    case "between":
      content.ratios(...rule.members.map(({ weight }): number => weight));
      break;
    case "aimed":
      writeAxis(mapDirection(hand, side, rule.axis));
      if (rule.upright !== undefined) {
        writeAxis(mapDirection(hand, side, rule.upright.axis));
        writeAxis(
          mapDirection(
            hand,
            side,
            rotateVector(inverse(own.rotation), rule.upright.toward),
          ),
        );
      }
      break;
    case "held":
      content.second(schedule.seconds[frame.moment]!);
      break;
    case "mass":
    case "projected":
      // Both read axes of the world and every solid or mass of a body, of which no image is stated.
      if (
        hand < 0 ||
        Array.from(bodies.values()).some((
        { symmetry },
      ): boolean => symmetry >= 0)
      )
        return false;
      content.attitude(own.rotation);
      if (rule.type === "projected")
        writeAxis(rotateVector(inverse(own.rotation), rule.direction ?? { x: 0, y: -1, z: 0 }));
      for (const body of frame.bodies) {
        const { rig, start, fixed } = staging.bodies[body]!;
        content.text(view.rigNumber(rig), names.get(body)?.place ?? -1);
        if (names.has(body)) continue;
        if (
          !fixed ||
          start === null ||
          !writeFrameContent(content, view, { type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() } })
        )
          return false;
        content.ratios(...start.values);
      }
      break;
    case "base":
    case "delayed":
      return false;
  }
  return frame.of.every((one: IAutoMovieResolvedFrame): boolean =>
    writeFrameContent(content, view, one),
  );

  function writeAxis({ x, y, z }: IAutoMovieVector3): void {
    content.ratios(x, y, z);
  }
}
