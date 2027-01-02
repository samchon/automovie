import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieStagingApproach,
} from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { assumeError } from "./assumeError";
import { checkBounds } from "./checkBounds";
import { checkHold } from "./checkHold";
import { checkSolids } from "./checkSolids";
import { checkValues } from "./checkValues";
import { frameSite } from "./frameSite";
import { mapStatement } from "./mapStatement";
import { warnEmptyPredicates } from "./warnEmptyPredicates";

/** Test what more than one field of a statement decides. */
export function checkStatement(
  reading: IReading,
  { segments }: IReadingEntry,
  statement: PlainStatement,
  parts: INamedParts,
): void {
  const { report } = reading;
  const { frames, coordinates } = parts;
  mapStatement.walk(statement, segments, (
    { field: { type }, value, segments: place, owners },
  ): void => {
    if (type === "directions")
      checkHold(report, place, value as AutoMovieResolvedNumbers<IAutoMovieDirections>, statement.type === "relation");
    if (type === "bounds")
      checkBounds(reading, place, value as object, owners[owners.length - 1]!);
  });
  switch (statement.type) {
    case "instant":
      statement.bounds?.forEach(({ least, most }, index: number): void => {
        if (least !== undefined && most !== undefined)
          AutoMovieGeometryRigReadingOperations.checkRange(report, [...segments, "bounds", index], { least, most });
      });
      if (statement.at?.type === "event")
        warnEmptyPredicates(report, [...segments, "at", "that"], statement.at.that);
      break;
    case "base": {
      const { keys, root, phasePose, correction, body } = statement;
      if (
        keys.every(({ values }): boolean => values.length === 0) &&
        root === undefined &&
        phasePose === undefined
      )
        missing(["keys"], "A key with a value at least, or a root", "The base states no value.");
      if (root?.keys.length === 0)
        missing(["root", "keys"], "A key at least", "The root has no place.");
      checkValues(reading, segments, statement, parts);
      correction?.by?.forEach((one, index: number): void =>
        own(["correction", "by", index, "body"], one.body, body),
      );
      correction?.costs?.forEach(({ coordinate }, index: number): void =>
        own(
          ["correction", "costs", index, "coordinate", "body"],
          coordinate.body,
          body,
        ),
      );
      break;
    }
    case "relation": {
      const [a, b] = frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
      if (
        a.type === "fixed" &&
        b.type === "fixed" &&
        a.body === b.body &&
        a.link === b.link
      )
        conflict(["b"], "A frame on another link", "Both frames are rigid in one link, or in the world, so nothing can hold between them.", "Name what it touches.");
      if (statement.meet === "surfaces")
        [a, b].forEach((frame, side: number): void => {
          if (frameSite(reading, frame) === null)
            conflict([side === 0 ? "a" : "b"], "A site", "Surfaces can only meet at sites, and this frame is none.", "Name a site, or let the frames meet.");
        });
      if (
        AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every((name): boolean => statement.hold?.[name]?.type === "open")
      )
        conflict(["hold"], "One direction that is not open", "All directions are open, so nothing holds.", "Hold one, or remove the relation.");
      checkEdges([], statement);
      statement.except?.forEach((one, index: number): void =>
        checkEdges(["except", index], one),
      );
      break;
    }
    case "coupling": {
      const { tie } = statement;
      tie.while?.forEach(({ range }, index: number): void => {
        AutoMovieGeometryRigReadingOperations.checkRange(
          report,
          [...segments, "tie", "while", index, "range"],
          range,
        );
      });
      AutoMovieGeometryRigReadingOperations.checkNumber(
        report,
        [...segments, "tie", "oneWay", "pitch"],
        tie.oneWay?.pitch,
        { above: 0 },
      );
      if (tie.type === "table") {
        AutoMovieGeometryRigReadingOperations.checkRising(report, [...segments, "tie", "rows"], "leader", tie.rows.map((
          { leader },
        ): number => leader), 2);
        break;
      }
      AutoMovieGeometryRigReadingOperations.checkRange(report, [...segments, "tie", "range"], tie.range);
      if (tie.terms.length === 0)
        missing(["tie", "terms"], "A term at least", "The sum has no term.");
      tie.terms.forEach(({ factor, count, table }, index: number): void => {
        if (count) {
          if (factor <= 0 || !Number.isSafeInteger(factor))
            AutoMovieGeometryRigReadingOperations.addFinding(report, {
              kind: "range",
              segments: [...segments, "tie", "terms", index, "factor"],
              value: factor,
              expected: "A positive whole count",
              reason: "A counted coupling factor must be a positive safe integer.",
              fix: "State a positive whole number.",
            });
        } else if (factor === 0)
          conflict(["tie", "terms", index, "factor"], "A factor that is not 0", "The term says nothing.", "Remove the term.");
        if (table !== undefined)
          AutoMovieGeometryRigReadingOperations.checkRising(report, [...segments, "tie", "terms", index, "table", "rows"], "at", table.rows.map((
            { at },
          ): number => at), 2);
      });
      break;
    }
    case "goal": {
      const { aim, approach, by } = statement;
      if (aim.type === "frame") {
        const { velocity, speedTolerance, turnTolerance } = aim;
        const [, frame] = frames;
        if (
          frames[0]?.type === "fixed" &&
          frame?.type === "fixed" &&
          frames[0].body === frame.body &&
          frames[0].link === frame.link
        )
          conflict(["aim", "frame"], "A frame that can move in the other one", "Both frames are rigid in one link, or in the world.", "Name the frame that shall be there.");
        if (velocity?.linear !== undefined && speedTolerance === undefined)
          assume(["aim", "speedTolerance"], "The greatest error of the speed", "A speed is stated without its error.", velocity.linear);
        if (velocity?.angular !== undefined && turnTolerance === undefined)
          assume(["aim", "turnTolerance"], "The greatest error of the turning speed", "A turning speed is stated without its error.", velocity.angular);
      }
      checkOwn(["approach"], approach as IAutoMovieStagingApproach | undefined);
      if (by?.length === 0)
        missing(["by"], "A coordinate at least", "No coordinate may move for the goal.");
      break;
    }
    case "path": {
      const { course } = statement;
      if (course.type === "rate") break;
      if (frames[0]?.type === "fixed" && frames[0].body < 0)
        conflict(["course", "frame"], "A frame of a body", "The frame of the world follows no way.", "Name the frame that moves.");
      const places: readonly unknown[] = course.type === "points"
        ? course.points
        : course.type === "route"
          ? course.pieces
          : course.places;
      if (places.length === 0)
        missing(["course", course.type === "points" ? "points" : course.type === "route" ? "pieces" : "places"], "One at least", "The way leads nowhere.");
      if (course.attitude.type === "keyed" && course.attitude.keys.length === 0)
        missing(["course", "attitude", "keys"], "A key at least", "Nothing tells how the frame is turned.");
      const last = course.type === "route"
        ? undefined
        : course.type === "points"
          ? course.points[course.points.length - 1]
          : course.places[course.places.length - 1];
      if (
        statement.pace.type === "keyed" &&
        last !== undefined &&
        last.at === undefined
      )
        missing(["pace"], "The moment of the last place", "The pace is keyed and nothing tells when the way ends.");
      break;
    }
    case "keys":
      if (statement.keys.every(({ values }): boolean => values.length === 0))
        missing(["keys"], "A key with a value at least", "Nothing is wanted.");
      checkValues(reading, segments, statement, parts);
      break;
    case "influence":
      if (
        (statement.law.type ===
        "impulse") !==
        (statement.when.type ===
        "moment")
      )
        conflict(["when"], statement.law.type === "impulse" ? "A moment" : "An interval", `A ${statement.law.type} ${statement.law.type === "impulse" ? "acts at one moment" : "lasts"}.`, "State the other kind of window.");
      break;
    case "addition": {
      if (statement.on.length === 0)
        missing(["on"], "A target at least", "The addition changes nothing.");
      if (statement.follows !== undefined)
        AutoMovieGeometryRigReadingOperations.checkRising(report, [...segments, "follows", "factors"], "at", statement.follows.factors.map((
        { at },
      ): number => at), 1);
      if (statement.law.type === "wave" && statement.law.sines.length === 0)
        missing(["law", "sines"], "A sine at least", "The wave is empty.");
      const ahead = coordinates[coordinates.length - 1];
      if (
        statement.law.type === "lag" &&
        coordinates.slice(0, statement.on.length).some((
        one,
      ): boolean => one !== ahead && one.body === ahead?.body && one.coordinates[0] === ahead.coordinates[0])
      )
        conflict(["law", "of"], "Another coordinate than the target", "The target would trail behind itself.", "Name the one that is ahead.");
      break;
    }
    case "manner": {
      const { of = [] } = statement;
      of.forEach((id: string, index: number): void => {
        if (of.indexOf(id) < index)
          AutoMovieGeometryRigReadingOperations.addFinding(report, { kind: "duplicate", segments: [...segments, "of", index], value: id, expected: "Each statement once", reason: `"${id}" is named twice.`, fix: "Remove one." });
      });
      break;
    }
    case "meeting":
      checkSolids(reading, segments, parts.sets[0]!, parts.sets[1]!);
      break;
    case "lock":
      if (coordinates.length === 0)
        missing(["coordinates"], "A coordinate at least", "Nothing is locked.");
      if (statement.while !== undefined)
        warnEmptyPredicates(report, [...segments, "while"], statement.while);
      break;
    case "replace": {
      const { ends, begins } = statement;
      begins.forEach(({ body }, index: number): void => {
        const declared = reading.staging.bodies[reading.bodies.get(body)!]!;
        for (const field of ["start", "exists"] as const)
          if (declared[field] !== undefined)
            conflict(["begins", index, "body"], "A body that states no begin of its own", `"${body}" states its ${field} itself.`, `Remove ${field} from the body.`);
        const at: IAutoMovieResolvedFrame = frames[index]!;
        if (
          at.type !== "fixed" || at.body < 0 || !ends.includes(reading.staging.bodies[at.body]!.id)
        )
          conflict(["begins", index, "at"], "A frame of a body that ends", "The new body has to stand where one of the old ones was.", "Name a frame of a body in ends.");
      });
      break;
    }
    case "cut":
    case "shape": {
      const rig: IAutoMovieResolvedRig | null | undefined = reading.rigs[reading.bodies.get(
        statement.body,
      )!];
      if (rig === null || rig === undefined) break;
      const { loose = [] } = rig.rig;
      const part: IAutoMovieRigLoose | undefined = loose.find(
        ({ id }): boolean => id === statement.loose,
      );
      if (
        part === undefined ||
        (part.type === "joints" &&
        statement.type === "shape")
      ) {
        AutoMovieGeometryRigReadingOperations.refuseName(
          report,
          [...segments, "loose"],
          statement.loose,
          `a loose part of "${statement.body}"${statement.type === "shape" ? " made of points" : ""}`,
          loose.flatMap(({ type, id }): readonly string[] =>
            type === "joints" && statement.type === "shape" ? [] : [id],
          ),
        );
        break;
      }
      if (statement.type === "cut") {
        if (
          statement.along.type === "line" &&
          statement.along.places.length < 2
        )
          missing(["along", "places"], "Two places at least", "The cut leads nowhere.");
        break;
      }
      if (part.type !== "joints" && statement.rest.length !== part.rest.length)
        AutoMovieGeometryRigReadingOperations.addFinding(report, {
          kind: "range", segments: [...segments, "rest"], value: statement.rest.length, expected: `${part.rest.length} numbers`,
          reason: `"${part.id}" has ${part.rest.length / 3} points.`, fix: "State a new place for each point of the part, in the same order.",
        });
      break;
    }
    case "condition":
      warnEmptyPredicates(report, [...segments, "that"], statement.that);
      break;
    case "set":
      if (statement.occurrence.length === 0 || statement.occurrence.some((part) => part.length === 0))
        missing(["occurrence"], "A non-empty environment occurrence path", "The set names no environment occurrence.");
      if (statement.axis.length === 0)
        missing(["axis"], "An axis name", "The set names no state axis.");
      if (statement.to.length === 0)
        missing(["to"], "A state value", "The set names no target state.");
      break;
    case "release":
      break;
  }

  /** Test how a relation begins and ends, or how it does around one of its exclusions. */
  function checkEdges(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    edges: Pick<Extract<PlainStatement, { readonly type: "relation" }>, "begin" | "end">,
  ): void {
    for (const side of ["begin", "end"] as const)
      if (
        edges[side]?.speed !== undefined &&
        edges[side]?.speedTolerance === undefined
      )
        assume([...place, side, "speedTolerance"], "The greatest error of the speed", "A speed is stated without its error.", edges[side]!.speed);
    const at: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, ...place, "end", "approach"];
    if (edges.end?.approach !== undefined)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "conflict", segments: at, expected: "No approach at an end", reason: "Nothing comes to a relation that ends.", fix: "State it at the begin.",
        remedy: { at },
      });
    checkOwn(
      [...place, "begin", "approach"],
      edges.begin?.approach as IAutoMovieStagingApproach | undefined,
    );
  }

  function checkOwn(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    approach: IAutoMovieStagingApproach | undefined,
  ): void {
    const seen: Set<string> = new Set<string>();
    approach?.own?.forEach((
      { coordinate: { body, of, axis } },
      index: number,
    ): void => {
      const name: string = `${body} ${of} ${axis ?? ""}`;
      if (seen.has(name))
        AutoMovieGeometryRigReadingOperations.addFinding(report, { kind: "duplicate", segments: [...segments, ...place, "own", index, "coordinate"], value: of, expected: "Each coordinate once", reason: `"${of}" has two times of its own.`, fix: "Join both, with further movements in beside." });
      seen.add(name);
    });
  }

  function own(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    body: string,
    expected: string,
  ): void {
    if (body !== expected)
      conflict(place, `A coordinate of "${expected}"`, `The base moves "${expected}" and not "${body}".`, "Name a coordinate of the same body.");
  }

  /** Take a hundredth of a stated speed as its error. */
  function assume(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    expected: string,
    reason: string,
    stated: unknown,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      warning: true,
      kind: "missing",
      segments: [...segments, ...place],
      expected,
      reason: `${reason} A hundredth of it is assumed.`,
      fix: "State it.",
      remedy: {
        at: [...segments, ...place],
        to: assumeError([stated], reading.staging.tolerance.distance),
      },
    });
  }

  function missing(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    expected: string,
    reason: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing",
      segments: [...segments, ...place],
      expected,
      reason,
      fix: "State it.",
    });
  }

  function conflict(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "conflict",
      segments: [...segments, ...place],
      expected,
      reason,
      fix,
    });
  }
}
