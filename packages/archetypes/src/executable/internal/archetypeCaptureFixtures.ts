import { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
