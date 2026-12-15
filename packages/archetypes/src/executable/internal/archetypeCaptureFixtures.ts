import { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeBar } from "../../architecture/structure/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBeerTap } from "../../architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBin } from "../../architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "../../architecture/structure/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeCellFront } from "../../architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeControl } from "../../architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeGate } from "../../architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeHatch } from "../../architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeMachine } from "../../architecture/interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeMirror } from "../../architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeObstacle } from "../../architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeRamp } from "../../architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeSaloonDoor } from "../../architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeStreetFixture } from "../../architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeSwitch } from "../../architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeValve } from "../../architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetypeWall } from "../../architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "../../architecture/building/AutoMovieArchetypeWindow";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The capture catalog's building subjects: doors and the windows, switches and
 * controls beside them, the climbing aids, the fixtures, the obstacles and the
 * street, each every kind of its producers at the middle of their bands.
 *
 * @returns The subjects by name, in the catalog's order.
 */
export function archetypeCaptureFixtures(): Readonly<Record<string, ArchetypeCaptureSubjectFactory>> {
  return {
    doors: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      "door-lever-right": requireArchetypeFixture(AutoMovieArchetypeDoor.create({ hardware: "lever" })),
      "door-knob-left": requireArchetypeFixture(AutoMovieArchetypeDoor.create({
        hinge: "left",
        hardware: "knob",
      })),
      "door-plate-right": requireArchetypeFixture(AutoMovieArchetypeDoor.create({ hardware: "plate" })),
      "door-sliding-left": requireArchetypeFixture(AutoMovieArchetypeDoor.create({
        kind: "sliding",
        hinge: "left",
      })),
      ...archetypeCaptureKinds(
        "window",
        AutoMovieArchetypeWindow.KINDS,
        (kind: AutoMovieArchetypeWindow.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeWindow.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "switch",
        AutoMovieArchetypeSwitch.KINDS,
        (kind: AutoMovieArchetypeSwitch.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeSwitch.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "control",
        AutoMovieArchetypeControl.KINDS,
        (kind: AutoMovieArchetypeControl.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeControl.create({ kind })),
      ),
      hatch: requireArchetypeFixture(AutoMovieArchetypeHatch.create()),
      beerTap: requireArchetypeFixture(AutoMovieArchetypeBeerTap.create()),
    }),
    climbing: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      stairs: requireArchetypeFixture(AutoMovieArchetypeStairs.create({ steps: 8 })),
      ramp: requireArchetypeFixture(AutoMovieArchetypeRamp.create()),
      ...archetypeCaptureKinds(
        "ladder",
        AutoMovieArchetypeLadder.KINDS,
        (kind: AutoMovieArchetypeLadder.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeLadder.create({ kind, rungs: 8 })),
      ),
      ...archetypeCaptureKinds(
        "bar",
        AutoMovieArchetypeBar.KINDS,
        (kind: AutoMovieArchetypeBar.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeBar.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "wall",
        AutoMovieArchetypeWall.KINDS,
        (kind: AutoMovieArchetypeWall.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeWall.create({ kind })),
      ),
    }),
    fixtures: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "sanitary",
        AutoMovieArchetypeSanitary.KINDS,
        (kind: AutoMovieArchetypeSanitary.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeSanitary.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "appliance",
        AutoMovieArchetypeAppliance.KINDS,
        (kind: AutoMovieArchetypeAppliance.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeAppliance.create({ kind })),
      ),
    }),
    obstacles: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(
      archetypeCaptureKinds(
        "obstacle",
        AutoMovieArchetypeObstacle.KINDS,
        (kind: AutoMovieArchetypeObstacle.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeObstacle.create({ kind })),
      ),
    ),
    street: (): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject({
      ...archetypeCaptureKinds(
        "streetFixture",
        AutoMovieArchetypeStreetFixture.KINDS,
        (kind: AutoMovieArchetypeStreetFixture.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeStreetFixture.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "bin",
        AutoMovieArchetypeBin.KINDS,
        (kind: AutoMovieArchetypeBin.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeBin.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "gate",
        AutoMovieArchetypeGate.KINDS,
        (kind: AutoMovieArchetypeGate.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeGate.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "machine",
        AutoMovieArchetypeMachine.KINDS,
        (kind: AutoMovieArchetypeMachine.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeMachine.create({ kind })),
      ),
      valve: requireArchetypeFixture(AutoMovieArchetypeValve.create()),
      elevator: requireArchetypeFixture(AutoMovieArchetypeElevator.create()),
      ...archetypeCaptureKinds(
        "handhold",
        AutoMovieArchetypeHandhold.KINDS,
        (kind: AutoMovieArchetypeHandhold.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeHandhold.create({ kind })),
      ),
      cellFront: requireArchetypeFixture(AutoMovieArchetypeCellFront.create(
        AutoMovieArchetypeCellFront.REFERENCE,
      )),
      saloonDoor: requireArchetypeFixture(AutoMovieArchetypeSaloonDoor.create()),
      ...archetypeCaptureKinds(
        "mirror",
        AutoMovieArchetypeMirror.KINDS,
        (kind: AutoMovieArchetypeMirror.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeMirror.create({ kind })),
      ),
      ...archetypeCaptureKinds(
        "board",
        AutoMovieArchetypeBoard.KINDS,
        (kind: AutoMovieArchetypeBoard.Kind): AutoMovieArchetype =>
          requireArchetypeFixture(AutoMovieArchetypeBoard.create({ kind })),
      ),
    }),
  };
}
