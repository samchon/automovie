import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeBar } from "../../architecture/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBin } from "../../architecture/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "../../architecture/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeCellFront } from "../../architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeControl } from "../../architecture/AutoMovieArchetypeControl";
import { AutoMovieArchetypeDoor } from "../../architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeElevator } from "../../architecture/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeGate } from "../../architecture/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHandhold } from "../../architecture/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeHatch } from "../../architecture/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeLadder } from "../../architecture/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeMirror } from "../../architecture/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeRamp } from "../../architecture/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeSaloonDoor } from "../../architecture/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeStairs } from "../../architecture/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeStreetFixture } from "../../architecture/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeSwitch } from "../../architecture/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeValve } from "../../architecture/AutoMovieArchetypeValve";
import { AutoMovieArchetypeWall } from "../../architecture/AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "../../architecture/AutoMovieArchetypeWindow";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";
import { archetypeCaptureSubject } from "./archetypeCaptureSubject";

/*
 * The capture catalog's building subjects: doors and the windows, switches and
 * controls beside them, the climbing aids, the fixtures, the obstacles and the
 * street, each every kind of its producers at the middle of their bands.
 * Parameter door: The lever door at rest, which the catalog also shows open.
 * Returns: The subjects by name, in the catalog's order.
 */
export function archetypeCaptureFixtures(
  door: ReturnType<typeof AutoMovieArchetypeDoor.create>,
): Readonly<Record<string, archetypeCaptureCatalog.ISubject>> {
  return {
    doors: archetypeCaptureSubject.still({
      "door-lever-right": door,
      "door-knob-left": AutoMovieArchetypeDoor.create({
        hinge: "left",
        hardware: "knob",
      }),
      "door-plate-right": AutoMovieArchetypeDoor.create({ hardware: "plate" }),
      "door-sliding-left": AutoMovieArchetypeDoor.create({
        kind: "sliding",
        hinge: "left",
      }),
      ...archetypeCaptureSubject.kinds(
        "window",
        AutoMovieArchetypeWindow.KINDS,
        (kind: AutoMovieArchetypeWindow.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeWindow.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "switch",
        AutoMovieArchetypeSwitch.KINDS,
        (kind: AutoMovieArchetypeSwitch.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSwitch.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "control",
        AutoMovieArchetypeControl.KINDS,
        (kind: AutoMovieArchetypeControl.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeControl.create({ kind }),
      ),
      hatch: AutoMovieArchetypeHatch.create(),
      beerTap: AutoMovieArchetypeBeerTap.create(),
    }),
    climbing: archetypeCaptureSubject.still({
      stairs: AutoMovieArchetypeStairs.create({ steps: 8 }),
      ramp: AutoMovieArchetypeRamp.create(),
      ...archetypeCaptureSubject.kinds(
        "ladder",
        AutoMovieArchetypeLadder.KINDS,
        (kind: AutoMovieArchetypeLadder.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLadder.create({ kind, rungs: 8 }),
      ),
      ...archetypeCaptureSubject.kinds(
        "bar",
        AutoMovieArchetypeBar.KINDS,
        (kind: AutoMovieArchetypeBar.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBar.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "wall",
        AutoMovieArchetypeWall.KINDS,
        (kind: AutoMovieArchetypeWall.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeWall.create({ kind }),
      ),
    }),
    fixtures: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "sanitary",
        AutoMovieArchetypeSanitary.KINDS,
        (kind: AutoMovieArchetypeSanitary.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSanitary.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "appliance",
        AutoMovieArchetypeAppliance.KINDS,
        (kind: AutoMovieArchetypeAppliance.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeAppliance.create({ kind }),
      ),
    }),
    obstacles: archetypeCaptureSubject.still(
      archetypeCaptureSubject.kinds(
        "obstacle",
        AutoMovieArchetypeObstacle.KINDS,
        (kind: AutoMovieArchetypeObstacle.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeObstacle.create({ kind }),
      ),
    ),
    street: archetypeCaptureSubject.still({
      ...archetypeCaptureSubject.kinds(
        "streetFixture",
        AutoMovieArchetypeStreetFixture.KINDS,
        (kind: AutoMovieArchetypeStreetFixture.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeStreetFixture.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "bin",
        AutoMovieArchetypeBin.KINDS,
        (kind: AutoMovieArchetypeBin.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBin.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "gate",
        AutoMovieArchetypeGate.KINDS,
        (kind: AutoMovieArchetypeGate.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeGate.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "machine",
        AutoMovieArchetypeMachine.KINDS,
        (kind: AutoMovieArchetypeMachine.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMachine.create({ kind }),
      ),
      valve: AutoMovieArchetypeValve.create(),
      elevator: AutoMovieArchetypeElevator.create(),
      ...archetypeCaptureSubject.kinds(
        "handhold",
        AutoMovieArchetypeHandhold.KINDS,
        (kind: AutoMovieArchetypeHandhold.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeHandhold.create({ kind }),
      ),
      cellFront: AutoMovieArchetypeCellFront.create(
        AutoMovieArchetypeCellFront.REFERENCE,
      ),
      saloonDoor: AutoMovieArchetypeSaloonDoor.create(),
      ...archetypeCaptureSubject.kinds(
        "mirror",
        AutoMovieArchetypeMirror.KINDS,
        (kind: AutoMovieArchetypeMirror.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMirror.create({ kind }),
      ),
      ...archetypeCaptureSubject.kinds(
        "board",
        AutoMovieArchetypeBoard.KINDS,
        (kind: AutoMovieArchetypeBoard.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBoard.create({ kind }),
      ),
    }),
  };
}
