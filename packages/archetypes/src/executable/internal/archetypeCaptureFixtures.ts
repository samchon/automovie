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
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";

/**
 * The capture catalog's building subjects: doors and the windows, switches and
 * controls beside them, the climbing aids, the fixtures, the obstacles and the
 * street, each every kind of its producers at the middle of their bands.
 * Parameter door: The lever door at rest, which the catalog also shows open.
 * Returns: The subjects by name, in the catalog's order.
 */
export function archetypeCaptureFixtures(
  door: ReturnType<typeof AutoMovieArchetypeDoor.create>,
): Readonly<Record<string, IArchetypeCaptureSubject>> {
  return {
    doors: createStillArchetypeCaptureSubject({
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
      ...archetypeCaptureKinds(
        "window",
        AutoMovieArchetypeWindow.KINDS,
        (kind: AutoMovieArchetypeWindow.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeWindow.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "switch",
        AutoMovieArchetypeSwitch.KINDS,
        (kind: AutoMovieArchetypeSwitch.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSwitch.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "control",
        AutoMovieArchetypeControl.KINDS,
        (kind: AutoMovieArchetypeControl.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeControl.create({ kind }),
      ),
      hatch: AutoMovieArchetypeHatch.create(),
      beerTap: AutoMovieArchetypeBeerTap.create(),
    }),
    climbing: createStillArchetypeCaptureSubject({
      stairs: AutoMovieArchetypeStairs.create({ steps: 8 }),
      ramp: AutoMovieArchetypeRamp.create(),
      ...archetypeCaptureKinds(
        "ladder",
        AutoMovieArchetypeLadder.KINDS,
        (kind: AutoMovieArchetypeLadder.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeLadder.create({ kind, rungs: 8 }),
      ),
      ...archetypeCaptureKinds(
        "bar",
        AutoMovieArchetypeBar.KINDS,
        (kind: AutoMovieArchetypeBar.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBar.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "wall",
        AutoMovieArchetypeWall.KINDS,
        (kind: AutoMovieArchetypeWall.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeWall.create({ kind }),
      ),
    }),
    fixtures: createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "sanitary",
        AutoMovieArchetypeSanitary.KINDS,
        (kind: AutoMovieArchetypeSanitary.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeSanitary.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "appliance",
        AutoMovieArchetypeAppliance.KINDS,
        (kind: AutoMovieArchetypeAppliance.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeAppliance.create({ kind }),
      ),
    }),
    obstacles: createStillArchetypeCaptureSubject(
      archetypeCaptureKinds(
        "obstacle",
        AutoMovieArchetypeObstacle.KINDS,
        (kind: AutoMovieArchetypeObstacle.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeObstacle.create({ kind }),
      ),
    ),
    street: createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "streetFixture",
        AutoMovieArchetypeStreetFixture.KINDS,
        (kind: AutoMovieArchetypeStreetFixture.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeStreetFixture.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "bin",
        AutoMovieArchetypeBin.KINDS,
        (kind: AutoMovieArchetypeBin.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBin.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "gate",
        AutoMovieArchetypeGate.KINDS,
        (kind: AutoMovieArchetypeGate.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeGate.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "machine",
        AutoMovieArchetypeMachine.KINDS,
        (kind: AutoMovieArchetypeMachine.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMachine.create({ kind }),
      ),
      valve: AutoMovieArchetypeValve.create(),
      elevator: AutoMovieArchetypeElevator.create(),
      ...archetypeCaptureKinds(
        "handhold",
        AutoMovieArchetypeHandhold.KINDS,
        (kind: AutoMovieArchetypeHandhold.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeHandhold.create({ kind }),
      ),
      cellFront: AutoMovieArchetypeCellFront.create(
        AutoMovieArchetypeCellFront.REFERENCE,
      ),
      saloonDoor: AutoMovieArchetypeSaloonDoor.create(),
      ...archetypeCaptureKinds(
        "mirror",
        AutoMovieArchetypeMirror.KINDS,
        (kind: AutoMovieArchetypeMirror.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeMirror.create({ kind }),
      ),
      ...archetypeCaptureKinds(
        "board",
        AutoMovieArchetypeBoard.KINDS,
        (kind: AutoMovieArchetypeBoard.Kind): AutoMovieArchetype =>
          AutoMovieArchetypeBoard.create({ kind }),
      ),
    }),
  };
}
