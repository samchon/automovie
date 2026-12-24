import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeDoor } from "../../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeOverheadBin } from "../../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import { AutoMovieArchetypeTurnstile } from "../../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeSeat } from "../../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeCar } from "../../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeTransitBus } from "../../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWheelchair } from "../../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeRailCarriage } from "../../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { seatbeltTongueCases } from "../../cases/seatbeltTongueCases";
import { CAR_INPUTS } from "../../cases/internal/CAR_INPUTS";
import { FURNITURE_INPUTS } from "../../cases/internal/FURNITURE_INPUTS";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** The door's lock option: shut, open and with its deadbolt turned. */
const DEADBOLT = {
  rise: 0.08,
  cylinderDiameter: 0.022,
  cylinderProjection: 0.008,
  thumbturnLength: 0.045,
  turn: 90,
} as const;

/** Fixtures of a building and its street. */
export const buildingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "door-hardware": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      shut: AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", deadbolt: DEADBOLT }, 31),
      open: {
        declaration: AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", deadbolt: DEADBOLT }, 31),
        state: { hinge: [70] },
      },
      turned: {
        declaration: AutoMovieArchetypeDoor.create({ kind: "hinged", hinge: "right", hardware: "lever", deadbolt: DEADBOLT }, 31),
        state: { deadboltThumbturn: [DEADBOLT.turn] },
      },
    }),
  seat: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeSeat.create({ kind: "office", ...FURNITURE_INPUTS.seat.office }, 31),
      swivel: {
        declaration: AutoMovieArchetypeSeat.create({ kind: "office", ...FURNITURE_INPUTS.seat.office, backHeight: 0.45 }, 31),
        state: { swivel: [180] },
      },
      reclined: {
        declaration: AutoMovieArchetypeSeat.create({ kind: "office", ...FURNITURE_INPUTS.seat.office, backHeight: 0.45 }, 31),
        state: { recline: [25] },
      },
    }),
  turnstile: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      tripod: AutoMovieArchetypeTurnstile.create({ kind: "tripod", ...AutoMovieArchetypeTurnstile.REFERENCE.tripod }),
      flap: AutoMovieArchetypeTurnstile.create({ kind: "flap", ...AutoMovieArchetypeTurnstile.REFERENCE.flap }),
      open: {
        declaration: AutoMovieArchetypeTurnstile.create({ kind: "flap", ...AutoMovieArchetypeTurnstile.REFERENCE.flap }),
        state: { leftPaddleLeaf: [90], rightPaddleLeaf: [90] },
      },
    }),
  "overhead-bin": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      closed: AutoMovieArchetypeOverheadBin.create({ ...AutoMovieArchetypeOverheadBin.REFERENCE }),
      open: {
        declaration: AutoMovieArchetypeOverheadBin.create({ ...AutoMovieArchetypeOverheadBin.REFERENCE }),
        state: { doorHinge: [90] },
      },
    }),
  "floor-hazard-patch": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      puddle: AutoMovieArchetypeFloorHazardPatch.create({ kind: "puddle", ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.puddle }),
      wet: AutoMovieArchetypeFloorHazardPatch.create({ kind: "wetFloorPatch", ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.wetFloorPatch }),
      sign: AutoMovieArchetypeFloorHazardPatch.create({ kind: "wetFloorSign", ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.wetFloorSign }),
    }),
  "car-cockpit": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeCar.create({ ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" } }, 7),
      moved: {
        declaration: AutoMovieArchetypeCar.create({ ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" } }, 7),
        state: { driverDoor: [60], gearSelector: [15], parkingBrake: [30], turnSignalStalk: [10] },
      },
    }),
  "seatbelt-tongue": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: seatbeltTongueCases["seatbelt-tongue"]!.create(),
    }),
  "wheelchair-transfer": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled", model: "ergo3-410-7", wheelLocks: true, swingAwayFootplates: true, removableArmrests: true }, 1),
      transfer: {
        declaration: AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled", model: "ergo3-410-7", wheelLocks: true, swingAwayFootplates: true, removableArmrests: true }, 1),
        state: (contacts) => Object.fromEntries(
          ["leftWheelLock", "rightWheelLock", "footplateHingeLeft", "footplateHingeRight", "leftArmRelease", "rightArmRelease"].map(
            (joint) => [joint, [contacts.find(({ id }) => id === joint)!.travel!]],
          ),
        ),
      },
    }),
  "transit-bus-fittings": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeTransitBus.create({ aisleWidth: 0.59, standingFittings: { straps: 6 }, fareReader: true }),
      swung: {
        declaration: AutoMovieArchetypeTransitBus.create({ aisleWidth: 0.59, standingFittings: { straps: 6 }, fareReader: true }),
        state: { strapPendulum1: [30], stopButton: [0.004] },
      },
    }),
  "rail-carriage-fittings": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: AutoMovieArchetypeRailCarriage.create({ seatHeight: 0.45, standingFittings: { straps: 8 } }),
      swung: {
        declaration: AutoMovieArchetypeRailCarriage.create({ seatHeight: 0.45, standingFittings: { straps: 8 } }),
        state: { strapPendulum1: [30] },
      },
    }),
};
