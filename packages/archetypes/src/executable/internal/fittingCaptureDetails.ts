import type { IAutoMoviePartUse } from "@automovie/interface";

import { JACKET_INPUTS } from "../cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../cases/internal/WEARABLE_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHalter } from "../../templates/animals/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHobble } from "../../templates/animals/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeJellyfish } from "../../templates/animals/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeLungeWhip } from "../../templates/animals/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypeBellFrame } from "../../templates/architecture/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin } from "../../templates/architecture/AutoMovieArchetypeBin";
import { AutoMovieArchetypeClimbingHold } from "../../templates/architecture/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrosstie } from "../../templates/architecture/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "../../templates/architecture/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge } from "../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLoadingTower } from "../../templates/architecture/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRobotArm } from "../../templates/architecture/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeRopeStanchions } from "../../templates/architecture/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout } from "../../templates/architecture/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSectionalDoor } from "../../templates/architecture/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeSeesaw } from "../../templates/architecture/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing } from "../../templates/architecture/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTrafficCone } from "../../templates/architecture/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeValve } from "../../templates/architecture/AutoMovieArchetypeValve";
import { AutoMovieArchetypeBook } from "../../templates/props/AutoMovieArchetypeBook";
import { AutoMovieArchetypeCamera } from "../../templates/props/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeCargoPod } from "../../templates/props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeChopsticks } from "../../templates/props/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeComb } from "../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeCyclingHelmet } from "../../templates/props/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../templates/props/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeHammock } from "../../templates/props/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeLaceUpShoe } from "../../templates/props/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLighter } from "../../templates/props/AutoMovieArchetypeLighter";
import { AutoMovieArchetypePhone } from "../../templates/props/AutoMovieArchetypePhone";
import { AutoMovieArchetypePlankCoffer } from "../../templates/props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePotteryWheel } from "../../templates/props/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypePourVessel } from "../../templates/props/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeRadio } from "../../templates/props/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../templates/props/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeScenicBasket } from "../../templates/props/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeScubaSet } from "../../templates/props/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSculptingStand } from "../../templates/props/AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeSledgehammer } from "../../templates/props/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSqueezeTube } from "../../templates/props/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeStageBladeProp } from "../../templates/props/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../templates/props/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "../../templates/props/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "../../templates/props/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp } from "../../templates/props/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin } from "../../templates/props/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeTablet } from "../../templates/props/AutoMovieArchetypeTablet";
import { AutoMovieArchetypeTabletopSocialProps } from "../../templates/props/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeWallClock } from "../../templates/props/household/AutoMovieArchetypeWallClock";
import { AutoMovieArchetypeUmbrella } from "../../templates/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeZipperPouch } from "../../templates/props/AutoMovieArchetypeZipperPouch";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;

/** Public creators without dimension bands need a concrete specimen for both views. */
export function fittingCaptureDetails(): Readonly<Record<string, {
  create: (options: DetailOptions) => IAutoMoviePartUse;
}>> {
  const withSeed = (part: Parameters<typeof AutoMovieArchetypePart.use>[0], options: DetailOptions, seed?: number): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(part, seed === undefined ? { ...options } : { ...options, seed });
  const { mass: helmetKg, ...helmet } = AutoMovieArchetypeCyclingHelmet.REFERENCE;
  const { mass: diveMaskKg, ...diveMask } = AutoMovieArchetypeDiveMask.REFERENCE;
  const { mass: shoeKg, ...shoe } = AutoMovieArchetypeLaceUpShoe.REFERENCE;
  const { mass: scubaKg, ...scuba } = AutoMovieArchetypeScubaSet.REFERENCE;
  const { mass: sledgeKg, ...sledge } = AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer;
  const { mass: foilKg, ...foil } = AutoMovieArchetypeStageBladeProp.REFERENCE.foil;
  const { mass: stageShoeKg, ...stageShoe } = WEARABLE_INPUTS.stageFootwear;
  const { mass: jacketKg, ...jacket } = JACKET_INPUTS;
  const { mass: maceKg, ...mace } = AutoMovieArchetypeStageWeaponProp.REFERENCE.mace;
  const { mass: finKg, ...fin } = AutoMovieArchetypeSwimFin.REFERENCE;
  const { mass: cargoKg, ...cargo } = AutoMovieArchetypeCargoPod.REFERENCE;
  const { mass: cofferKg, ...coffer } = AutoMovieArchetypePlankCoffer.REFERENCE;
  const { mass: basketKg, ...basket } = AutoMovieArchetypeScenicBasket.REFERENCE;
  const { mass: tubeKg, ...tube } = AutoMovieArchetypeSqueezeTube.REFERENCE;
  const { mass: bookKg, ...book } = AutoMovieArchetypeBook.REFERENCE;
  const { mass: combKg, ...comb } = AutoMovieArchetypeComb.REFERENCE;
  const { mass: hammockKg, ...hammock } = AutoMovieArchetypeHammock.REFERENCE;
  const { mass: standKg, ...stand } = AutoMovieArchetypeSculptingStand.REFERENCE;
  const { mass: clockKg, ...clock } = AutoMovieArchetypeTabletopSocialProps.REFERENCE.chessClock;
  const { mass: wallClockKg, ...wallClock } = AutoMovieArchetypeWallClock.REFERENCE;

  return {
    AutoMovieArchetypeSectionalDoor: {
      create: (options) => withSeed(AutoMovieArchetypeSectionalDoor.part({ ...AutoMovieArchetypeSectionalDoor.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeRobotArm: {
      create: (options) => withSeed(AutoMovieArchetypeRobotArm.part({ ...AutoMovieArchetypeRobotArm.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeBellFrame: {
      create: (options) => withSeed(AutoMovieArchetypeBellFrame.part({ ...AutoMovieArchetypeBellFrame.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeBin: {
      create: (options) => withSeed(AutoMovieArchetypeBin.part({ kind: "wheelieBin" }), options, 1),
    },
    AutoMovieArchetypeClimbingHold: {
      create: (options) => withSeed(AutoMovieArchetypeClimbingHold.part({ ...AutoMovieArchetypeClimbingHold.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeCrosstie: {
      create: (options) => withSeed(AutoMovieArchetypeCrosstie.part({ ...AutoMovieArchetypeCrosstie.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeCrowdBarrier: {
      create: (options) => withSeed(AutoMovieArchetypeCrowdBarrier.part({ ...AutoMovieArchetypeCrowdBarrier.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeDrawbridge: {
      create: (options) => withSeed(AutoMovieArchetypeDrawbridge.part({ ...AutoMovieArchetypeDrawbridge.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeLoadingTower: {
      create: (options) => withSeed(AutoMovieArchetypeLoadingTower.part({ ...AutoMovieArchetypeLoadingTower.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeRopeStanchions: {
      create: (options) => withSeed(AutoMovieArchetypeRopeStanchions.part({ ...AutoMovieArchetypeRopeStanchions.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeRoundabout: {
      create: (options) => withSeed(AutoMovieArchetypeRoundabout.part({ ...AutoMovieArchetypeRoundabout.REFERENCE }), options),
    },
    AutoMovieArchetypeSeesaw: {
      create: (options) => withSeed(AutoMovieArchetypeSeesaw.part({ ...AutoMovieArchetypeSeesaw.REFERENCE }), options),
    },
    AutoMovieArchetypeSwing: {
      create: (options) => withSeed(AutoMovieArchetypeSwing.part({ ...AutoMovieArchetypeSwing.REFERENCE }), options),
    },
    AutoMovieArchetypeTrafficCone: {
      create: (options) => withSeed(AutoMovieArchetypeTrafficCone.part({ model: "cone 18 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 18 in"] }), options, 1),
    },
    AutoMovieArchetypeValve: {
      create: (options) => withSeed(AutoMovieArchetypeValve.part({ model: "4in", ...AutoMovieArchetypeValve.REFERENCE["4in"] }), options, 1),
    },
    AutoMovieArchetypeCyclingHelmet: {
      create: (options) => withSeed(AutoMovieArchetypeCyclingHelmet.part({ ...helmet, kg: helmetKg }), options, 1),
    },
    AutoMovieArchetypeDiveMask: {
      create: (options) => withSeed(AutoMovieArchetypeDiveMask.part({ ...diveMask, kg: diveMaskKg }), options, 1),
    },
    AutoMovieArchetypeLaceUpShoe: {
      create: (options) => withSeed(AutoMovieArchetypeLaceUpShoe.part({ ...shoe, kg: shoeKg }), options, 1),
    },
    AutoMovieArchetypeScubaSet: {
      create: (options) => withSeed(AutoMovieArchetypeScubaSet.part({ ...scuba, kg: scubaKg }), options, 1),
    },
    AutoMovieArchetypeSledgehammer: {
      create: (options) => withSeed(AutoMovieArchetypeSledgehammer.part({ kind: "sledgehammer", ...sledge, kg: sledgeKg }), options, 1),
    },
    AutoMovieArchetypeStageBladeProp: {
      create: (options) => withSeed(AutoMovieArchetypeStageBladeProp.part({ kind: "foil", ...foil, kg: foilKg }), options, 1),
    },
    AutoMovieArchetypeStageFittedCarrier: {
      create: (options) => withSeed(AutoMovieArchetypeStageFittedCarrier.part({ display: 1.16, kg: 0.25 }), options),
    },
    AutoMovieArchetypeStageFootwear: {
      create: (options) => withSeed(AutoMovieArchetypeStageFootwear.part({ kind: "shoe", ...stageShoe, kg: stageShoeKg }), options, 1),
    },
    AutoMovieArchetypeStageJacket: {
      create: (options) => withSeed(AutoMovieArchetypeStageJacket.part({ ...jacket, kg: jacketKg }), options, 1),
    },
    AutoMovieArchetypeStageWeaponProp: {
      create: (options) => withSeed(AutoMovieArchetypeStageWeaponProp.part({ kind: "mace", ...mace, kg: maceKg }), options, 1),
    },
    AutoMovieArchetypeSwimFin: {
      create: (options) => withSeed(AutoMovieArchetypeSwimFin.part({ ...fin, kg: finKg }), options, 1),
    },
    AutoMovieArchetypeCamera: {
      create: (options) => withSeed(AutoMovieArchetypeCamera.part({}), options, 1),
    },
    AutoMovieArchetypePhone: {
      create: (options) => withSeed(AutoMovieArchetypePhone.part({}), options, 1),
    },
    AutoMovieArchetypeRadio: {
      create: (options) => withSeed(AutoMovieArchetypeRadio.part({}), options, 1),
    },
    AutoMovieArchetypeRemote: {
      create: (options) => withSeed(AutoMovieArchetypeRemote.part({}), options, 1),
    },
    AutoMovieArchetypeTablet: {
      create: (options) => withSeed(AutoMovieArchetypeTablet.part({}), options, 1),
    },
    AutoMovieArchetypeCargoPod: {
      create: (options) => withSeed(AutoMovieArchetypeCargoPod.part({ ...cargo, kg: cargoKg }), options, 1),
    },
    AutoMovieArchetypePlankCoffer: {
      create: (options) => withSeed(AutoMovieArchetypePlankCoffer.part({ ...coffer, kg: cofferKg }), options, 1),
    },
    AutoMovieArchetypePourVessel: {
      create: (options) => withSeed(AutoMovieArchetypePourVessel.part({ kind: "pitcher" }), options, 1),
    },
    AutoMovieArchetypeScenicBasket: {
      create: (options) => withSeed(AutoMovieArchetypeScenicBasket.part({ kind: "coilBasket", ...basket, kg: basketKg }), options, 1),
    },
    AutoMovieArchetypeSqueezeTube: {
      create: (options) => withSeed(AutoMovieArchetypeSqueezeTube.part({ ...tube, kg: tubeKg }), options, 1),
    },
    AutoMovieArchetypeZipperPouch: {
      create: (options) => withSeed(AutoMovieArchetypeZipperPouch.part({}), options),
    },
    AutoMovieArchetypeBook: {
      create: (options) => withSeed(AutoMovieArchetypeBook.part({ ...book, kg: bookKg }), options, 1),
    },
    AutoMovieArchetypeChopsticks: {
      create: (options) => withSeed(AutoMovieArchetypeChopsticks.part({}), options),
    },
    AutoMovieArchetypeComb: {
      create: (options) => withSeed(AutoMovieArchetypeComb.part({ ...comb, kg: combKg }), options, 1),
    },
    AutoMovieArchetypeHammock: {
      create: (options) => withSeed(AutoMovieArchetypeHammock.part({ ...hammock, kg: hammockKg }), options, 1),
    },
    AutoMovieArchetypeLighter: {
      create: (options) => withSeed(AutoMovieArchetypeLighter.part({ model: "J26" }), options, 1),
    },
    AutoMovieArchetypePotteryWheel: {
      create: (options) => withSeed(AutoMovieArchetypePotteryWheel.part({}), options),
    },
    AutoMovieArchetypeSculptingStand: {
      create: (options) => withSeed(AutoMovieArchetypeSculptingStand.part({ ...stand, kg: standKg }), options, 1),
    },
    AutoMovieArchetypeTabletopSocialProps: {
      create: (options) => withSeed(AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", ...clock, kg: clockKg }), options, 1),
    },
    AutoMovieArchetypeUmbrella: {
      create: (options) => withSeed(AutoMovieArchetypeUmbrella.part({ ...AutoMovieArchetypeUmbrella.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeWallClock: {
      create: (options) => withSeed(AutoMovieArchetypeWallClock.part({ ...wallClock, kg: wallClockKg }), options, 1),
    },
    AutoMovieArchetypeJellyfish: {
      create: (options) => withSeed(AutoMovieArchetypeJellyfish.part({ ...AutoMovieArchetypeJellyfish.REFERENCE }), options, 1),
    },
    AutoMovieArchetypeHalter: {
      create: (options) => withSeed(AutoMovieArchetypeHalter.part({ ...AutoMovieArchetypeHalter.REFERENCE }), options),
    },
    AutoMovieArchetypeHobble: {
      create: (options) => withSeed(AutoMovieArchetypeHobble.part({ ...AutoMovieArchetypeHobble.REFERENCE }), options),
    },
    AutoMovieArchetypeLungeWhip: {
      create: (options) => withSeed(AutoMovieArchetypeLungeWhip.part({}), options),
    },
  };
}
