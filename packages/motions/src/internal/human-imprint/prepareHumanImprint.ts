import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePlanarGeometry,
  type AutoMovieCoreGroundImprint,
} from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionHumanPerformance,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { finishImprintPreparation } from "../nonhuman-transport/imprint-refusal/finishImprintPreparation";
import { refuseImprintContact } from "../nonhuman-transport/imprint-refusal/refuseImprintContact";
import type { IHumanImprint } from "./IHumanImprint";

/**
 * Bind each selected contact window of a person, such as a foot's support, to
 * the ground it presses, as `prepareLeggedImprint` binds a stance.
 *
 * Each row names a placed window by its id, in strictly increasing order; the
 * window must be the named person's and last a positive time. On yielding
 * ground a loaded row's displayed contact point at the window's start must lie
 * on the original ground within the film's rigid bound and inside the row's
 * outline. The load acts over the window and the impression stays after it.
 *
 * @param props The display reader, original ground, material and rows.
 * @returns Prepared ground history, or null with each refused row's finding,
 *   followed by the ground model's findings at the original rows.
 */
export function prepareHumanImprint(
  props: IHumanImprint,
): ReturnType<typeof AutoMovieCoreGroundImprint.prepare> {
  const { reader, ground, material }: IHumanImprint = props;
  const contacts: (AutoMovieCoreGroundImprint.IContact & { index: number })[] = [];
  const errors: IAutoMovieConstraintError[] = [];
  const yielding: boolean = material.compliance > 0 && material.depth > 0;
  const batches: Map<number, IAutoMovieMotionHumanPerformance.IDisplayBatch> = new Map();
  let previous: number = -1;
  for (const [row, { subject, contact, load, outline }] of props.contacts.entries()) {
    const axis: string = `contacts[${row}]`;
    const before: number = errors.length;
    const window: IAutoMovieMotionHumanPerformance.IPlacedContact | undefined =
      reader.contacts[contact];
    if (
      window === undefined ||
      window.id !== contact ||
      window.subject !== subject ||
      contact <= previous ||
      !(window.end > window.start)
    ) {
      errors.push(refuseImprintContact(
        `${axis}.contact`,
        contact,
        "Choose distinct placed windows of the named person in id order, each lasting a positive time.",
      ));
    } else previous = contact;
    if (!Number.isFinite(load) || load < 0)
      errors.push(refuseImprintContact(`${axis}.load`, load, "Use a finite nonnegative normal load."));
    if (window === undefined || errors.length !== before) continue;
    if (yielding && load > 0) {
      let batch: IAutoMovieMotionHumanPerformance.IDisplayBatch | undefined = batches.get(window.start);
      if (batch === undefined) {
        batch = reader(window.start);
        batches.set(window.start, batch);
      }
      const point: IAutoMovieVector3 | null = displayedPoint(batch, window);
      if (point === null) {
        errors.push(refuseImprintContact(
          `${axis}.contact`,
          contact,
          "Prepare the reader with this person's contacts, so the window's contact point is displayed at its start.",
        ));
        continue;
      }
      const height: number = ground.sample?.(point.x, point.z).height ?? ground.height(point.x, point.z);
      const gap: number = point.y - height;
      // The surface height and the XZ patch constrain separate coordinates.
      if (Math.abs(gap) > AutoMovieCoreFilmTolerance.RIGID)
        errors.push(refuseImprintContact(`${axis}.ground`, gap, "Use the performance's original ground."));
      if (
        !AutoMovieCorePlanarGeometry.pointInPolygon(
          { x: point.x, y: point.z },
          outline.map((corner: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x: corner.x, y: corner.z })),
        )
      )
        errors.push(refuseImprintContact(
          `${axis}.outline`,
          contact,
          "Enclose the displayed contact point at the window's start.",
        ));
      if (errors.length !== before) continue;
    }
    contacts.push({
      index: row,
      start: window.start,
      end: window.end,
      load,
      outline: (): readonly IAutoMovieVector3[] => outline,
    });
  }
  return finishImprintPreparation(ground, material, contacts, errors);
}

/** The displayed contact point of a window in a batch, or null. */
function displayedPoint(
  batch: IAutoMovieMotionHumanPerformance.IDisplayBatch,
  window: IAutoMovieMotionHumanPerformance.IPlacedContact,
): IAutoMovieVector3 | null {
  const displayed: IAutoMovieMotionHumanPerformance.IDisplayedContact | undefined = batch.people
    .find(({ subject }): boolean => subject === window.subject)
    ?.contacts?.active.find(({ window: active }): boolean => active.id === window.id);
  const geometry: IAutoMovieMotionHumanPerformance.IContactPoint["geometry"] | undefined =
    displayed?.effector.geometry;
  return geometry === undefined || geometry.type === "unavailable" ? null : geometry.point;
}
