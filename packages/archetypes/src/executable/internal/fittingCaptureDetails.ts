import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBellFrame as BellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin as Bin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeBook as Book } from "../../models/props/household/AutoMovieArchetypeBook";
import { AutoMovieArchetypeCamera as Camera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { AutoMovieArchetypeCargoPod as CargoPod } from "../../models/props/container/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeChopsticks as Chopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeClimbingHold as ClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeComb as Comb } from "../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeCrosstie as Crosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier as CrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeCyclingHelmet as CyclingHelmet } from "../../models/props/equipment/AutoMovieArchetypeCyclingHelmet";
import { AutoMovieArchetypeDiveMask as DiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { AutoMovieArchetypeDrawbridge as Drawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeHalter as Halter } from "../../models/animals/equid/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHammock as Hammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeHobble as Hobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeJellyfish as Jellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeLaceUpShoe as LaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { AutoMovieArchetypeLighter as Lighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeLoadingTower as LoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeLungeWhip as LungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypePhone as Phone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { AutoMovieArchetypePlankCoffer as PlankCoffer } from "../../models/props/container/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypePotteryWheel as PotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { AutoMovieArchetypePourVessel as PourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";
import { AutoMovieArchetypeRadio as Radio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote as Remote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { AutoMovieArchetypeRobotArm as RobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeRopeStanchions as RopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout as Roundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeScenicBasket as ScenicBasket } from "../../models/props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeScubaSet as ScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";
import { AutoMovieArchetypeSculptingStand as SculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { AutoMovieArchetypeSectionalDoor as SectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeSeesaw as Seesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSledgehammer as Sledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { AutoMovieArchetypeSqueezeTube as SqueezeTube } from "../../models/props/container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeStageBladeProp as StageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { AutoMovieArchetypeStageFittedCarrier as StageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { AutoMovieArchetypeStageFootwear as StageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { AutoMovieArchetypeStageJacket as StageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { AutoMovieArchetypeStageWeaponProp as StageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";
import { AutoMovieArchetypeSwimFin as SwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";
import { AutoMovieArchetypeSwing as Swing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTablet as Tablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";
import { AutoMovieArchetypeTabletopSocialProps as TabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeTrafficCone as TrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUmbrella as Umbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeValve as Valve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { AutoMovieArchetypeWallClock as WallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { AutoMovieArchetypeZipperPouch as ZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { JACKET_INPUTS } from "../cases/internal/JACKET_INPUTS";
import { WEARABLE_INPUTS } from "../cases/internal/WEARABLE_INPUTS";

/** Public creators without dimension bands need a concrete specimen for both views. */
export function fittingCaptureDetails(): Readonly<Record<string, {
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;
}>> {
  return {
    AutoMovieArchetypeSectionalDoor: {
      create: (options) => SectionalDoor.create({ ...SectionalDoor.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRobotArm: {
      create: (options) => RobotArm.create({ ...RobotArm.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeBellFrame: {
      create: (options) => BellFrame.create({ ...BellFrame.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeBin: {
      create: (options) => Bin.create({ kind: "wheelieBin", ...options }, 1),
    },
    AutoMovieArchetypeClimbingHold: {
      create: (options) => ClimbingHold.create({ ...ClimbingHold.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCrosstie: {
      create: (options) => Crosstie.create({ ...Crosstie.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCrowdBarrier: {
      create: (options) => CrowdBarrier.create({ ...CrowdBarrier.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeDrawbridge: {
      create: (options) => Drawbridge.create({ ...Drawbridge.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLoadingTower: {
      create: (options) => LoadingTower.create({ ...LoadingTower.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRopeStanchions: {
      create: (options) => RopeStanchions.create({ ...RopeStanchions.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeRoundabout: {
      create: (options) => Roundabout.create({ ...Roundabout.REFERENCE, ...options }),
    },
    AutoMovieArchetypeSeesaw: {
      create: (options) => Seesaw.create({ ...Seesaw.REFERENCE, ...options }),
    },
    AutoMovieArchetypeSwing: {
      create: (options) => Swing.create({ ...Swing.REFERENCE, ...options }),
    },
    AutoMovieArchetypeTrafficCone: {
      create: (options) => TrafficCone.create({ model: "cone 18 in", ...TrafficCone.REFERENCE["cone 18 in"], ...options }, 1),
    },
    AutoMovieArchetypeValve: {
      create: (options) => Valve.create({ model: "4in", ...Valve.REFERENCE["4in"], ...options }, 1),
    },
    AutoMovieArchetypeCyclingHelmet: {
      create: (options) => CyclingHelmet.create({ ...CyclingHelmet.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeDiveMask: {
      create: (options) => DiveMask.create({ ...DiveMask.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLaceUpShoe: {
      create: (options) => LaceUpShoe.create({ ...LaceUpShoe.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeScubaSet: {
      create: (options) => ScubaSet.create({ ...ScubaSet.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeSledgehammer: {
      create: (options) => Sledgehammer.create({ kind: "sledgehammer", ...Sledgehammer.REFERENCE.sledgehammer, ...options }, 1),
    },
    AutoMovieArchetypeStageBladeProp: {
      create: (options) => StageBladeProp.create({ kind: "foil", ...StageBladeProp.REFERENCE.foil, ...options }, 1),
    },
    AutoMovieArchetypeStageFittedCarrier: {
      create: (options) => StageFittedCarrier.create({ display: 1.16, mass: 0.25, ...options }),
    },
    AutoMovieArchetypeStageFootwear: {
      create: (options) => StageFootwear.create({ kind: "shoe", ...WEARABLE_INPUTS.stageFootwear, ...options }, 1),
    },
    AutoMovieArchetypeStageJacket: {
      create: (options) => StageJacket.create({ ...JACKET_INPUTS, ...options }, 1),
    },
    AutoMovieArchetypeStageWeaponProp: {
      create: (options) => StageWeaponProp.create({ kind: "mace", ...StageWeaponProp.REFERENCE.mace, ...options }, 1),
    },
    AutoMovieArchetypeSwimFin: {
      create: (options) => SwimFin.create({ ...SwimFin.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeCamera: {
      create: (options) => Camera.create({ ...options }, 1),
    },
    AutoMovieArchetypePhone: {
      create: (options) => Phone.create({ ...options }, 1),
    },
    AutoMovieArchetypeRadio: {
      create: (options) => Radio.create({ ...options }, 1),
    },
    AutoMovieArchetypeRemote: {
      create: (options) => Remote.create({ ...options }, 1),
    },
    AutoMovieArchetypeTablet: {
      create: (options) => Tablet.create({ ...options }, 1),
    },
    AutoMovieArchetypeCargoPod: {
      create: (options) => CargoPod.create({ ...CargoPod.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypePlankCoffer: {
      create: (options) => PlankCoffer.create({ ...PlankCoffer.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypePourVessel: {
      create: (options) => PourVessel.create({ kind: "pitcher", ...options }, 1),
    },
    AutoMovieArchetypeScenicBasket: {
      create: (options) => ScenicBasket.create({ kind: "coilBasket", ...ScenicBasket.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeSqueezeTube: {
      create: (options) => SqueezeTube.create({ ...SqueezeTube.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeZipperPouch: {
      create: (options) => ZipperPouch.create({ ...options }),
    },
    AutoMovieArchetypeBook: {
      create: (options) => Book.create({ ...Book.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeChopsticks: {
      create: (options) => Chopsticks.create({ ...options }),
    },
    AutoMovieArchetypeComb: {
      create: (options) => Comb.create({ ...Comb.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeHammock: {
      create: (options) => Hammock.create({ ...Hammock.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeLighter: {
      create: (options) => Lighter.create({ model: "J26", ...options }, 1),
    },
    AutoMovieArchetypePotteryWheel: {
      create: (options) => PotteryWheel.create({ ...options }),
    },
    AutoMovieArchetypeSculptingStand: {
      create: (options) => SculptingStand.create({ ...SculptingStand.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeTabletopSocialProps: {
      create: (options) => TabletopSocialProps.create({ kind: "chessClock", ...TabletopSocialProps.REFERENCE.chessClock, ...options }, 1),
    },
    AutoMovieArchetypeUmbrella: {
      create: (options) => Umbrella.create({ ...Umbrella.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeWallClock: {
      create: (options) => WallClock.create({ ...WallClock.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeJellyfish: {
      create: (options) => Jellyfish.create({ ...Jellyfish.REFERENCE, ...options }, 1),
    },
    AutoMovieArchetypeHalter: {
      create: (options) => Halter.create({ ...Halter.REFERENCE, ...options }),
    },
    AutoMovieArchetypeHobble: {
      create: (options) => Hobble.create({ ...Hobble.REFERENCE, ...options }),
    },
    AutoMovieArchetypeLungeWhip: {
      create: (options) => LungeWhip.create({ ...options }),
    },
  };
}
