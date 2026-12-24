import type { AutoMovieCompilerModel } from "@automovie/compiler";
import { BUILDING_INPUTS } from "../cases/internal/BUILDING_INPUTS";
import { MACHINE_INPUTS } from "../cases/internal/MACHINE_INPUTS";
import { MIRROR_INPUTS } from "../cases/internal/MIRROR_INPUTS";
import { MOUNTED_FIXTURE_INPUTS } from "../cases/internal/MOUNTED_FIXTURE_INPUTS";
import { WALL_INPUTS } from "../cases/internal/WALL_INPUTS";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { OBSTACLE_INPUTS } from "../cases/internal/OBSTACLE_INPUTS";
import { PLUMBING_INPUTS } from "../cases/internal/PLUMBING_INPUTS";
import { SANITARY_INPUTS } from "../cases/internal/SANITARY_INPUTS";
import { STREET_INPUTS } from "../cases/internal/STREET_INPUTS";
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
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { archetypeCaptureKinds } from "./capture-subjects/archetypeCaptureKinds";
import { createStillArchetypeCaptureSubject } from "./capture-subjects/createStillArchetypeCaptureSubject";

/**
 * The capture catalog's building subjects: doors and the windows, switches and
 * controls beside them, the climbing aids, the fixtures, the obstacles and the
 * street, each every kind of its producers at the selected seeded sizes.
 *
 * @returns The subjects by name, in the catalog's order.
 */
export function archetypeCaptureFixtures(): Readonly<Record<string, ArchetypeCaptureSubjectFactory>> {
  return {
    doors: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      "door-lever-right": AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever" }, 31),
      "door-knob-left": AutoMovieArchetypeDoor.create({
        kind: "hinged", hinge: "left",
        hardware: "knob", grip: 0.052, projection: 0.065, latchTurn: 45,
      }, 31),
      "door-plate-right": AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "plate", backset: 0.09 }, 31),
      "door-sliding-left": AutoMovieArchetypeDoor.create({
        kind: "sliding",
        hinge: "left",
      }, 31),
      ...archetypeCaptureKinds(
        "window",
        AutoMovieArchetypeWindow.KINDS,
        (kind: AutoMovieArchetypeWindow.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeWindow.create(
            {
              ...BUILDING_INPUTS[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "switch",
        AutoMovieArchetypeSwitch.KINDS,
        (kind: AutoMovieArchetypeSwitch.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeSwitch.create(
            {
              ...MOUNTED_FIXTURE_INPUTS.switch[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "control",
        AutoMovieArchetypeControl.KINDS,
        (kind: AutoMovieArchetypeControl.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeControl.create(
            {
              kind,
            },
            1,
          ),
      ),
      hatch: AutoMovieArchetypeHatch.create(
        {
          ...BUILDING_INPUTS.hatch,
        },
        1,
      ),
      beerTap: AutoMovieArchetypeBeerTap.create({ ...PLUMBING_INPUTS.beerTap }, 7),
    }),
    climbing: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      stairs: AutoMovieArchetypeStairs.create(
        {
          ...BUILDING_INPUTS.stairs,
          steps: 8,
        },
        1,
      ),
      ramp: AutoMovieArchetypeRamp.create(
        {
          ...BUILDING_INPUTS.ramp,
        },
        1,
      ),
      ...archetypeCaptureKinds(
        "ladder",
        AutoMovieArchetypeLadder.KINDS,
        (kind: AutoMovieArchetypeLadder.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeLadder.create(
            {
              ...(kind === "fixed" ? BUILDING_INPUTS.fixedLadder : BUILDING_INPUTS.ladder),
              rungs: 8,
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "bar",
        AutoMovieArchetypeBar.KINDS,
        (kind: AutoMovieArchetypeBar.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeBar.create(
            {
              ...MOUNTED_FIXTURE_INPUTS.bar[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "wall",
        AutoMovieArchetypeWall.KINDS,
        (kind: AutoMovieArchetypeWall.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeWall.create(WALL_INPUTS[kind]),
      ),
    }),
    fixtures: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      ...archetypeCaptureKinds(
        "sanitary",
        AutoMovieArchetypeSanitary.KINDS,
        (kind: AutoMovieArchetypeSanitary.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeSanitary.create({ ...SANITARY_INPUTS[kind] }, 7),
      ),
      ...archetypeCaptureKinds(
        "appliance",
        AutoMovieArchetypeAppliance.KINDS,
        (kind: AutoMovieArchetypeAppliance.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeAppliance.create({ kind }, 31),
      ),
    }),
    obstacles: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler,
      archetypeCaptureKinds(
        "obstacle",
        AutoMovieArchetypeObstacle.KINDS,
        (kind: AutoMovieArchetypeObstacle.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeObstacle.create({ kind, ...OBSTACLE_INPUTS[kind] }, 7),
      ),
    ),
    street: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => createStillArchetypeCaptureSubject(compiler, {
      ...archetypeCaptureKinds(
        "streetFixture",
        AutoMovieArchetypeStreetFixture.KINDS,
        (kind: AutoMovieArchetypeStreetFixture.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeStreetFixture.create({ kind, ...STREET_INPUTS[kind] }, 7),
      ),
      ...archetypeCaptureKinds(
        "bin",
        AutoMovieArchetypeBin.KINDS,
        (kind: AutoMovieArchetypeBin.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeBin.create(
            {
              kind,
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "gate",
        AutoMovieArchetypeGate.KINDS,
        (kind: AutoMovieArchetypeGate.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeGate.create(
            {
              ...BUILDING_INPUTS[kind],
            },
            1,
          ),
      ),
      ...archetypeCaptureKinds(
        "machine",
        AutoMovieArchetypeMachine.KINDS,
        (kind: AutoMovieArchetypeMachine.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeMachine.create(
            {
              ...MACHINE_INPUTS[kind],
            },
            1,
          ),
      ),
      valve: AutoMovieArchetypeValve.create({ ...PLUMBING_INPUTS.valve, model: "4in" }, 7),
      elevator: AutoMovieArchetypeElevator.create({ mass: 750, wall: 0.05, leaf: 0.03 }, 7),
      ...archetypeCaptureKinds(
        "handhold",
        AutoMovieArchetypeHandhold.KINDS,
        (kind: AutoMovieArchetypeHandhold.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeHandhold.create(
            {
              ...BUILDING_INPUTS[kind],
            },
            1,
          ),
      ),
      cellFront: AutoMovieArchetypeCellFront.create(
        {
          ...AutoMovieArchetypeCellFront.REFERENCE,
          ...MOUNTED_FIXTURE_INPUTS.cellFront,
        },
        1,
      ),
      saloonDoor: AutoMovieArchetypeSaloonDoor.create(
        {
          ...BUILDING_INPUTS.saloonDoor,
        },
        1,
      ),
      ...archetypeCaptureKinds(
        "mirror",
        AutoMovieArchetypeMirror.KINDS,
        (kind: AutoMovieArchetypeMirror.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeMirror.create(MIRROR_INPUTS[kind], 3),
      ),
      ...archetypeCaptureKinds(
        "board",
        AutoMovieArchetypeBoard.KINDS,
        (kind: AutoMovieArchetypeBoard.Kind): IAutoMovieModelDeclaration =>
          AutoMovieArchetypeBoard.create(
            {
              ...MOUNTED_FIXTURE_INPUTS.board[kind],
            },
            1,
          ),
      ),
    }),
  };
}
