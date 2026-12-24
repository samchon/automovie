import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypePen } from "../../../models/props/equipment/AutoMovieArchetypePen";
import { AutoMovieArchetypeLaptop } from "../../../models/props/instrument/AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePhone } from "../../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypeStylus } from "../../../models/props/instrument/AutoMovieArchetypeStylus";
import { AutoMovieArchetypeMicrophone } from "../../../models/music/AutoMovieArchetypeMicrophone";
import { CLICK_PEN_INPUTS } from "../../cases/internal/CLICK_PEN_INPUTS";
import { KEYBOARD_INPUTS } from "../../cases/internal/KEYBOARD_INPUTS";
import { MICROPHONE_INPUTS } from "../../cases/internal/MICROPHONE_INPUTS";
import { accessHardwareCases } from "../../cases/accessHardwareCases";
import { cameraStandCases } from "../../cases/cameraStandCases";
import { coinCases } from "../../cases/coinCases";
import { keyRingCases } from "../../cases/keyRingCases";
import { walletCases } from "../../cases/walletCases";
import { computerMouseCases } from "../../cases/computerMouseCases";
import { deskBoomMicCases } from "../../cases/deskBoomMicCases";
import { selfieStickCases } from "../../cases/selfieStickCases";
import { deskMonitorCases } from "../../cases/deskMonitorCases";
import { gamepadCases } from "../../cases/gamepadCases";
import { keyboardCases } from "../../cases/keyboardCases";
import { ownDeviceCases } from "../../cases/ownDeviceCases";
import { paymentHardwareCases } from "../../cases/paymentHardwareCases";
import { presentationToolsCases } from "../../cases/presentationToolsCases";
import { productionGearCases } from "../../cases/productionGearCases";
import { rollatorCases } from "../../cases/rollatorCases";
import { celloCases } from "../../cases/celloCases";
import { clinicalMedicalCases } from "../../cases/clinicalMedicalCases";
import { djDeckCases } from "../../cases/djDeckCases";
import { drumKitCases } from "../../cases/drumKitCases";
import { windInstrumentCases } from "../../cases/windInstrumentCases";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import { atTravelEnd } from "../capture-subjects/atTravelEnd";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

const LAPTOP_PALM_REST = {
  depth: 0.07,
  trackpadWidth: 0.1,
  trackpadDepth: 0.055,
} as const;

/** Handheld devices, instruments and machines with controls. */
export const devicesTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "click-pen": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 25, column: 17 }, ...CLICK_PEN_INPUTS }),
      pressed: {
        declaration: AutoMovieArchetypePen.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 27, column: 22 }, ...CLICK_PEN_INPUTS }),
        state: { clickButton: [CLICK_PEN_INPUTS.clickButton.travel] },
      },
    }),
  laptop: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      open: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 33, column: 13 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
      closed: {
        declaration: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 35, column: 22 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
        state: (affordances) => ({
          hinge: [affordances.find(({ id }) => id === "hinge")!.travel!],
        }),
      },
      pressed: {
        declaration: AutoMovieArchetypeLaptop.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 41, column: 22 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest: LAPTOP_PALM_REST }),
        state: (affordances) => ({
          powerButton: [affordances.find(({ id }) => id === "powerButton")!.travel!],
        }),
      },
    }),
  microphone: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      handheld: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 51, column: 17 }, ...MICROPHONE_INPUTS.handheld }, 1),
      boomStand: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 52, column: 18 }, ...MICROPHONE_INPUTS.boomStand }, 1),
      boomStandRaised: {
        declaration: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 54, column: 24 }, ...MICROPHONE_INPUTS.boomStand }, 1),
        state: (affordances) => ({
          height: [affordances.find(({ id }) => id === "height")!.travel!],
        }),
      },
      boomStandTilted: {
        declaration: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 79, column: 22 }, ...MICROPHONE_INPUTS.boomStand }, 1),
        state: { tilt: [MICROPHONE_INPUTS.boomStand.tilt] },
      },
      lavalier: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 60, column: 17 }, kind: "lavalier", ...AutoMovieArchetypeMicrophone.REFERENCE.lavalier }, 1),
      lavalierOpen: {
        declaration: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 84, column: 22 }, kind: "lavalier", ...AutoMovieArchetypeMicrophone.REFERENCE.lavalier }, 1),
        state: (affordances) => ({
          jaw: [affordances.find(({ id }) => id === "jaw")!.travel!],
        }),
      },
      deskStand: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 61, column: 18 }, kind: "deskStand", ...AutoMovieArchetypeMicrophone.REFERENCE.deskStand }, 1),
      deskStandMuted: {
        declaration: AutoMovieArchetypeMicrophone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 63, column: 24 }, kind: "deskStand", ...AutoMovieArchetypeMicrophone.REFERENCE.deskStand }, 1),
        state: (affordances) => ({
          muteButton: [affordances.find(({ id }) => id === "muteButton")!.travel!],
        }),
      },
    }),
  "computer-mouse": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const mouse = computerMouseCases["computerMouse-mouse"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      mouse,
      mousepad: computerMouseCases["computerMouse-mousepad"]!.create(),
      pressed: atTravelEnd(mouse, "leftButton"),
    });
  },
  "access-hardware": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const keypad = accessHardwareCases["accessHardware-keypad"]!.create();
    const bell = accessHardwareCases["accessHardware-doorbell"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      key: accessHardwareCases["accessHardware-key"]!.create(),
      keycard: accessHardwareCases["accessHardware-keycard"]!.create(),
      keypad,
      keypadPressed: atTravelEnd(keypad, "enterKey"),
      bell,
      bellPressed: atTravelEnd(bell, "button"),
    });
  },
  coin: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      coin: coinCases["coin-rest"]!.create(),
    }),
  "key-ring": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const bunch = keyRingCases["keyRing-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      bunch,
      swung: atTravelEnd(bunch, "key0"),
    });
  },
  wallet: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const wallet = walletCases["wallet-closed"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      closed: wallet,
      open: atTravelEnd(wallet, "foldHinge"),
    });
  },
  "camera-stand": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const tripod = cameraStandCases["cameraStand-tripod"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      tripod,
      ringLight: cameraStandCases["cameraStand-ring-light"]!.create(),
      raised: atTravelEnd(tripod, "height"),
      tipped: atTravelEnd(tripod, "tilt"),
    });
  },
  "desk-boom-mic": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const arm = deskBoomMicCases["deskBoomMic-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      arm,
      folded: atTravelEnd(arm, "upperPitch"),
    });
  },
  "selfie-stick": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const stick = selfieStickCases["selfieStick-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      stick,
      extended: atTravelEnd(stick, "extension"),
    });
  },
  "desk-monitor": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const single = deskMonitorCases["deskMonitor-single"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      single,
      dualStand: deskMonitorCases["deskMonitor-dual"]!.create(),
      raised: atTravelEnd(single, "height"),
      tipped: atTravelEnd(single, "tilt", "reverse"),
    });
  },
  gamepad: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const pad = gamepadCases["gamepad-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      pad,
      stickPushed: atTravelEnd(pad, "leftStickPitch"),
      triggerPulled: atTravelEnd(pad, "rightTrigger"),
    });
  },
  "presentation-tools": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const pointer = presentationToolsCases["presentationTools-pointer"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      marker: presentationToolsCases["presentationTools-marker"]!.create(),
      markerCap: presentationToolsCases["presentationTools-marker-cap"]!.create(),
      eraser: presentationToolsCases["presentationTools-eraser"]!.create(),
      pointer,
      pointerPressed: atTravelEnd(pointer, "thumbButton"),
    });
  },
  "payment-hardware": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const terminal = paymentHardwareCases["paymentHardware-terminal"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      card: paymentHardwareCases["paymentHardware-card"]!.create(),
      terminal,
      keyPressed: atTravelEnd(terminal, "pinEnter"),
    });
  },
  "production-gear": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const clapper = productionGearCases["productionGear-clapperboard"]!.create();
    const boom = productionGearCases["productionGear-boom-pole"]!.create();
    const rig = productionGearCases["productionGear-rig"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      clapper,
      clapperOpen: atTravelEnd(clapper, "hinge"),
      boom,
      boomExtended: atTravelEnd(boom, "extension"),
      rig,
      rigTilted: atTravelEnd(rig, "tilt"),
    });
  },
  rollator: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const rollator = rollatorCases["walker-rollator"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      rollator,
      braked: atTravelEnd(rollator, "leftBrakeLever"),
      seatFolded: atTravelEnd(rollator, "seatFold"),
    });
  },
  cello: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      cello: celloCases["cello-rest"]!.create(),
      bow: celloCases["cello-bow"]!.create(),
    }),
  "clinical-medical": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const syringe = clinicalMedicalCases["clinicalMedical-syringe"]!.create();
    const thermometer = clinicalMedicalCases["clinicalMedical-thermometer"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      stethoscope: clinicalMedicalCases["clinicalMedical-stethoscope"]!.create(),
      syringe,
      drawn: atTravelEnd(syringe, "plunger"),
      needleCap: clinicalMedicalCases["clinicalMedical-needle-cap"]!.create(),
      thermometer,
      thermometerPressed: atTravelEnd(thermometer, "button"),
      bandage: clinicalMedicalCases["clinicalMedical-bandage"]!.create(),
      stretcher: clinicalMedicalCases["clinicalMedical-stretcher"]!.create(),
    });
  },
  "dj-deck": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const deck = djDeckCases["djDeck-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      deck,
      crossfaded: atTravelEnd(deck, "crossfader", "reverse"),
      cued: atTravelEnd(deck, "cueLeft"),
    });
  },
  "drum-kit": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const kit = drumKitCases["drumKit-rest"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      kit,
      kicked: atTravelEnd(kit, "kickPedal"),
    });
  },
  "wind-instrument": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const trumpet = windInstrumentCases["windInstrument-trumpet"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      flute: windInstrumentCases["windInstrument-flute"]!.create(),
      saxophone: windInstrumentCases["windInstrument-saxophone"]!.create(),
      trumpet,
      valvePressed: atTravelEnd(trumpet, "valve2"),
    });
  },
  phone: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      released: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 49, column: 17 }, model: "iphone16" }, 1),
      pressed: {
        declaration: AutoMovieArchetypePhone.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 51, column: 22 }, model: "iphone16" }, 1),
        state: (affordances) => ({
          sideButton: [affordances.find(({ id }) => id === "sideButton")!.travel!],
        }),
      },
    }),
  "own-devices": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const camera = ownDeviceCases["device-camera-of-an-own-size"]!.create();
    const tablet = ownDeviceCases["device-tablet-of-an-own-size"]!.create();
    const remote = ownDeviceCases["device-remote-of-an-own-size"]!.create();
    const radio = ownDeviceCases["device-radio-of-an-own-size"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      phone: ownDeviceCases["device-phone-of-an-own-size"]!.create(),
      camera,
      shutterPressed: atTravelEnd(camera, "button"),
      tablet,
      tabletPressed: atTravelEnd(tablet, "topButton"),
      remote,
      remotePressed: atTravelEnd(remote, "button"),
      radio,
      talking: atTravelEnd(radio, "talk"),
      turnedUp: atTravelEnd(radio, "volume"),
    });
  },
  "own-keyboard": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const keyboard = keyboardCases["keyboard-desktop-of-an-own-size"]!.create();
    return createStillArchetypeCaptureSubject(compiler, {
      keyboard,
      pressed: atTravelEnd(keyboard, "spacePress"),
    });
  },
  stylus: (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      stylus: AutoMovieArchetypeStylus.create({ location: { file: "src/executable/internal/topics/devicesTopicCaptures.ts", line: 59, column: 15 }, ...AutoMovieArchetypeStylus.REFERENCE }, 1),
    }),
};
