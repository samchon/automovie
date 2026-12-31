import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IFrameNames } from "./IFrameNames";
import type { PlainFrame } from "./PlainFrame";
import { drawScatter } from "./drawScatter";
import { findBody } from "./findBody";
import { offsetFrame } from "./offsetFrame";
import { resolveBodyFrame } from "./resolveBodyFrame";

/**
 * Turn a declared frame into numbers. What is rigid in a link or in the world is folded
 * into one transform, and everything else keeps its rule.
 *
 * It needs no staging, only what the names mean, so a frame of a finished motion is read by
 * the same function.
 *
 * @returns `null` with the fault in the report, also when a rig was refused.
 */
export function resolveFrame(
  names: IFrameNames,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  frame: PlainFrame,
): IAutoMovieResolvedFrame | null {
  switch (frame.type) {
    case "world":
      return {
        type: "fixed",
        body: -1,
        link: -1,
        site: -1,
        transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
      };
    case "body":
      return resolveBodyFrame(names, report, segments, frame);
    case "offset": {
      const { by, shift, scatter } = frame;
      const from: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "from"],
        frame.from,
      );
      if (
        AutoMovieGeometryRigReadingOperations.checkRotation(report, [...segments, "by", "rotation"], by.rotation) === false ||
        from === null
      )
        return null;
      const position: IAutoMovieRigidTransform["position"] = shift === undefined
        ? by.position
        : {
            x: by.position.x + (shift.x ?? 0),
            y: by.position.y + (shift.y ?? 0),
            z: by.position.z + (shift.z ?? 0),
          };
      const moved: IAutoMovieRigidTransform = {
        position,
        rotation: by.rotation,
      };
      return offsetFrame(
        from,
        frame.from,
        scatter === undefined
          ? moved
          : AutoMovieGeometryRigidTransform.prepareCompose(moved)(drawScatter(scatter, names.address)),
      );
    }
    case "carried":
      return derive([
        resolveFrame(names, report, [...segments, "frame"], frame.frame),
        resolveFrame(names, report, [...segments, "from"], frame.from),
        resolveFrame(names, report, [...segments, "to"], frame.to),
      ]);
    case "aligned":
      return derive([
        resolveFrame(names, report, [...segments, "place"], frame.place),
        resolveFrame(names, report, [...segments, "attitude"], frame.attitude),
      ]);
    case "mass": {
      if (frame.bodies.length === 0)
        refuse("missing", "bodies", "One body at least", "The mass of no body has no centre.", "Name the bodies whose masses count.");
      const bodies: readonly number[] = findBodies("bodies", frame.bodies);
      return bodies.includes(-1)
        ? null
        : derived({ bodies: Int32Array.from(bodies) });
    }
    case "between": {
      const { members } = frame;
      if (members.length < 2)
        refuse("missing", "members", "Two frames at least", `The mean has ${members.length} frames.`, "Name the other frame, or this one alone.");
      const sound: readonly boolean[] = members.map(
        ({ weight }, member: number): boolean =>
          AutoMovieGeometryRigReadingOperations.checkNumber(
            report,
            [...segments, "members", member, "weight"],
            weight,
            { least: 0 },
          ),
      );
      if (
        members.length > 1 &&
        sound.includes(false) === false &&
        members.every((
        { weight },
      ): boolean => weight === 0)
      )
        refuse("range", "members", "One weight above 0", "All weights are 0.", "Give the frame that counts a weight.");
      return derive(
        members.map(({ frame: one }, member: number) =>
          resolveFrame(
            names,
            report,
            [...segments, "members", member, "frame"],
            one,
          ),
        ),
      );
    }
    case "aimed": {
      const { axis, upright } = frame;
      const from: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "from"],
        frame.from,
      );
      const toward: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "toward"],
        frame.toward,
      );
      const sound: boolean = [
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "axis"], axis),
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "upright", "axis"], upright?.axis),
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "upright", "toward"], upright?.toward),
      ].every((one: boolean): boolean => one);
      if (
        sound &&
        upright !== undefined &&
        AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, upright.axis)) <= AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE
      )
        refuse("conflict", "upright", "An axis that is not along axis", "The upright axis lies along the aimed one and cannot decide the turn about it.", "State an axis square to it.");
      if (from?.type === "fixed" && toward?.type === "fixed" && from.body === toward.body && from.link === toward.link &&
        AutoMovieGeometryVector3.equals(from.transform.position, toward.transform.position))
        refuse("conflict", "toward", "A frame at another place", "The frame aims at its own origin.", "Name the target.");
      return derive([from, toward]);
    }
    case "projected": {
      const { direction, onto } = frame;
      const from: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "from"],
        frame.from,
      );
      AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "direction"], direction);
      if (onto.length === 0)
        refuse("missing", "onto", "One body at least", "No surface is named that the line could meet.", "Name the bodies whose surfaces are met.");
      const bodies: readonly number[] = findBodies("onto", onto);
      const own: number = from !== null && from.type !== "derived"
        ? bodies.indexOf(from.body)
        : -1;
      if (own >= 0 && bodies[own]! >= 0)
        refuse("conflict", "onto", "Other bodies than that of from", `The line starts on "${onto[own]}" itself.`, "Leave this body out.");
      return bodies.includes(-1)
        ? null
        : derive([from], { bodies: Int32Array.from(bodies) });
    }
    case "held": {
      const of: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "frame"],
        frame.frame,
      );
      const moment: number = names.momentOf(frame.at, [...segments, "at"]);
      if (moment < 0) return null;
      // A held frame already stands at every second. Resolve both names
      // for diagnostics, but keep only the reading that places this branch.
      return of?.type === "derived" && of.rule.type === "held"
        ? of
        : derive([of], { moment });
    }
    case "delayed": {
      const of: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "frame"],
        frame.frame,
      );
      const sound: boolean = AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...segments, "seconds"],
        frame.seconds,
        { least: 0, unit: "s" },
      );
      // Without a delay it is the frame that it names.
      return sound && frame.seconds > 0 ? derive([of]) : of;
    }
    case "base": {
      const of: IAutoMovieResolvedFrame | null = resolveFrame(
        names,
        report,
        [...segments, "frame"],
        frame.frame,
      );
      return derive([of], {
        statements: Int32Array.from(
          names.statementsOf(frame.without ?? [], [...segments, "without"]),
        ),
      });
    }
  }

  function derive(
    of: readonly (IAutoMovieResolvedFrame | null)[],
    rest: Partial<IAutoMovieResolvedFrameDerived> = {},
  ): IAutoMovieResolvedFrame | null {
    return of.every((one): one is IAutoMovieResolvedFrame => one !== null)
      ? derived({ of, ...rest })
      : null;
  }

  function derived(
    rest: Partial<IAutoMovieResolvedFrameDerived>,
  ): IAutoMovieResolvedFrame {
    return {
      type: "derived",
      rule: frame as IAutoMovieResolvedFrameDerived["rule"],
      of: [],
      bodies: new Int32Array(0),
      statements: new Int32Array(0),
      moment: -1,
      ...rest,
    };
  }

  function findBodies(
    field: string,
    ids: readonly string[],
  ): readonly number[] {
    return ids.map((id: string, index: number): number =>
      findBody(report, names.bodies, [...segments, field, index], id),
    );
  }

  function refuse(
    kind: "missing" | "range" | "conflict",
    field: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind,
      segments: [...segments, field],
      expected,
      reason,
      fix,
    });
  }
}
