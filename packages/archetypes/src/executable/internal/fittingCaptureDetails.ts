import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeCargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeComb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeCyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeHalter } from "../../models/animals/equid/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeHobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypePlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { JACKET_INPUTS } from "../cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../cases/internal/WEARABLE_INPUTS";

/** Public creators without dimension bands need a concrete specimen for both views. */
export function fittingCaptureDetails(): Readonly<Record<string, {
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;
}>> {
  return {
    AutoMovieArchetypeSectionalDoor: {
      create: (options) => AutoMovieArchetypeSectionalDoor.create({ ...AutoMovieArchetypeSectionalDoor.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRobotArm: {
      create: (options) => AutoMovieArchetypeRobotArm.create({ ...AutoMovieArchetypeRobotArm.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeBellFrame: {
      create: (options) => AutoMovieArchetypeBellFrame.create({ ...AutoMovieArchetypeBellFrame.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeBin: {
      create: (options) => AutoMovieArchetypeBin.create({ kind: "wheelieBin", ...options }, 1),
    },
    AutoMovieArchetypeClimbingHold: {
      create: (options) => AutoMovieArchetypeClimbingHold.create({ ...AutoMovieArchetypeClimbingHold.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCrosstie: {
      create: (options) => AutoMovieArchetypeCrosstie.create({ ...AutoMovieArchetypeCrosstie.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCrowdBarrier: {
      create: (options) => AutoMovieArchetypeCrowdBarrier.create({ ...AutoMovieArchetypeCrowdBarrier.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeDrawbridge: {
      create: (options) => AutoMovieArchetypeDrawbridge.create({ ...AutoMovieArchetypeDrawbridge.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLoadingTower: {
      create: (options) => AutoMovieArchetypeLoadingTower.create({ ...AutoMovieArchetypeLoadingTower.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRopeStanchions: {
      create: (options) => AutoMovieArchetypeRopeStanchions.create({ ...AutoMovieArchetypeRopeStanchions.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRoundabout: {
      create: (options) => AutoMovieArchetypeRoundabout.create({ ...AutoMovieArchetypeRoundabout.REFERENCE, ...options }),
    },
    AutoMovieArchetypeSeesaw: {
      create: (options) => AutoMovieArchetypeSeesaw.create({ ...AutoMovieArchetypeSeesaw.REFERENCE, ...options }),
    },
    AutoMovieArchetypeSwing: {
      create: (options) => AutoMovieArchetypeSwing.create({ ...AutoMovieArchetypeSwing.REFERENCE, ...options }),
    },
    AutoMovieArchetypeTrafficCone: {
      create: (options) => AutoMovieArchetypeTrafficCone.create({ model: "cone 18 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 18 in"], ...options }, 1),
    },
    AutoMovieArchetypeValve: {
      create: (options) => AutoMovieArchetypeValve.create({ model: "4in", ...AutoMovieArchetypeValve.REFERENCE["4in"], ...options }, 1),
    },
    AutoMovieArchetypeCyclingHelmet: {
      create: (options) => AutoMovieArchetypeCyclingHelmet.create({ ...AutoMovieArchetypeCyclingHelmet.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeDiveMask: {
      create: (options) => AutoMovieArchetypeDiveMask.create({ ...AutoMovieArchetypeDiveMask.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLaceUpShoe: {
      create: (options) => AutoMovieArchetypeLaceUpShoe.create({ ...AutoMovieArchetypeLaceUpShoe.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeScubaSet: {
      create: (options) => AutoMovieArchetypeScubaSet.create({ ...AutoMovieArchetypeScubaSet.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeSledgehammer: {
      create: (options) => AutoMovieArchetypeSledgehammer.create({ kind: "sledgehammer", ...AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer, ...options }, 1),
    },
    AutoMovieArchetypeStageBladeProp: {
      create: (options) => AutoMovieArchetypeStageBladeProp.create({ kind: "foil", ...AutoMovieArchetypeStageBladeProp.REFERENCE.foil, ...options }, 1),
    },
    AutoMovieArchetypeStageFittedCarrier: {
      create: (options) => AutoMovieArchetypeStageFittedCarrier.create({ display: 1.16, mass: 0.25, ...options }),
    },
    AutoMovieArchetypeStageFootwear: {
      create: (options) => AutoMovieArchetypeStageFootwear.create({ kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, ...options }, 1),
    },
    AutoMovieArchetypeStageJacket: {
      create: (options) => AutoMovieArchetypeStageJacket.create({ ...JACKET_INPUTS, ...options }, 1),
    },
    AutoMovieArchetypeStageWeaponProp: {
      create: (options) => AutoMovieArchetypeStageWeaponProp.create({ kind: "mace", ...AutoMovieArchetypeStageWeaponProp.REFERENCE.mace, ...options }, 1),
    },
    AutoMovieArchetypeSwimFin: {
      create: (options) => AutoMovieArchetypeSwimFin.create({ ...AutoMovieArchetypeSwimFin.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCamera: {
      create: (options) => AutoMovieArchetypeCamera.create({ ...options }, 1),
    },
    AutoMovieArchetypePhone: {
      create: (options) => AutoMovieArchetypePhone.create({ ...options }, 1),
    },
    AutoMovieArchetypeRadio: {
      create: (options) => AutoMovieArchetypeRadio.create({ ...options }, 1),
    },
    AutoMovieArchetypeRemote: {
      create: (options) => AutoMovieArchetypeRemote.create({ ...options }, 1),
    },
    AutoMovieArchetypeTablet: {
      create: (options) => AutoMovieArchetypeTablet.create({ ...options }, 1),
    },
    AutoMovieArchetypeCargoPod: {
      create: (options) => AutoMovieArchetypeCargoPod.create({ ...AutoMovieArchetypeCargoPod.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypePlankCoffer: {
      create: (options) => AutoMovieArchetypePlankCoffer.create({ ...AutoMovieArchetypePlankCoffer.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypePourVessel: {
      create: (options) => AutoMovieArchetypePourVessel.create({ kind: "pitcher", ...options }, 1),
    },
    AutoMovieArchetypeScenicBasket: {
      create: (options) => AutoMovieArchetypeScenicBasket.create({ kind: "coilBasket", ...AutoMovieArchetypeScenicBasket.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeSqueezeTube: {
      create: (options) => AutoMovieArchetypeSqueezeTube.create({ ...AutoMovieArchetypeSqueezeTube.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeZipperPouch: {
      create: (options) => AutoMovieArchetypeZipperPouch.create({ ...options }),
    },
    AutoMovieArchetypeBook: {
      create: (options) => AutoMovieArchetypeBook.create({ ...AutoMovieArchetypeBook.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeChopsticks: {
      create: (options) => AutoMovieArchetypeChopsticks.create({ ...options }),
    },
    AutoMovieArchetypeComb: {
      create: (options) => AutoMovieArchetypeComb.create({ ...AutoMovieArchetypeComb.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeHammock: {
      create: (options) => AutoMovieArchetypeHammock.create({ ...AutoMovieArchetypeHammock.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLighter: {
      create: (options) => AutoMovieArchetypeLighter.create({ model: "J26", ...options }, 1),
    },
    AutoMovieArchetypePotteryWheel: {
      create: (options) => AutoMovieArchetypePotteryWheel.create({ ...options }),
    },
    AutoMovieArchetypeSculptingStand: {
      create: (options) => AutoMovieArchetypeSculptingStand.create({ ...AutoMovieArchetypeSculptingStand.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeTabletopSocialProps: {
      create: (options) => AutoMovieArchetypeTabletopSocialProps.create({ kind: "chessClock", ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.chessClock, ...options }, 1),
    },
    AutoMovieArchetypeUmbrella: {
      create: (options) => AutoMovieArchetypeUmbrella.create({ ...AutoMovieArchetypeUmbrella.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeWallClock: {
      create: (options) => AutoMovieArchetypeWallClock.create({ ...AutoMovieArchetypeWallClock.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeJellyfish: {
      create: (options) => AutoMovieArchetypeJellyfish.create({ ...AutoMovieArchetypeJellyfish.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeHalter: {
      create: (options) => AutoMovieArchetypeHalter.create({ ...AutoMovieArchetypeHalter.REFERENCE, ...options }),
    },
    AutoMovieArchetypeHobble: {
      create: (options) => AutoMovieArchetypeHobble.create({ ...AutoMovieArchetypeHobble.REFERENCE, ...options }),
    },
    AutoMovieArchetypeLungeWhip: {
      create: (options) => AutoMovieArchetypeLungeWhip.create({ ...options }),
    },
  };
}
