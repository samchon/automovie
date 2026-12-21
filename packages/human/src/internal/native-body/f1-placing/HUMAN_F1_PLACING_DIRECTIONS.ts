import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";

/** Every placing direction: a family's `<family>.up` in its path's first segment, a relief's `<relief>.axis` and `<relief>.turn` in its window's segment. */
export const HUMAN_F1_PLACING_DIRECTIONS: Record<string, IAutoMovieHumanF1Placing.IPlaced> = {
  "trunk.up": { frame: "pelvis", local: [1, 0, 0] },
  "trunk.low.axis": { frame: "pelvis", local: [1, 0, 0] },
  "trunk.low.turn": { frame: "pelvis", local: [0, 0, 1] },
  "trunk.fork.axis": { frame: "pelvis", local: [1, 0, 0] },
  "trunk.fork.turn": { frame: "pelvis", local: [0, 0, 1] },
  "trunk.crotch.axis": { frame: "pelvis", local: [-0.4085, 0, -0.9128] },
  "trunk.crotch.turn": { frame: "pelvis", local: [0.9128, 0, -0.4085] },
  "trunk.crotch.twin.axis": { frame: "pelvis", local: [-0.4085, 0, 0.9128] },
  "trunk.crotch.twin.turn": { frame: "pelvis", local: [-0.9128, 0, -0.4085] },
  "trunk.chest.back.axis": { frame: "thorax", local: [1, 0, 0] },
  "trunk.chest.back.turn": { frame: "thorax", local: [0, 0, 1] },
  "trunk.chest.front.axis": { frame: "thorax", local: [-1, 0, 0] },
  "trunk.chest.front.turn": { frame: "thorax", local: [0, 0, -1] },
  "trunk.chest.side.axis": { frame: "thorax", local: [0, 0, -1] },
  "trunk.chest.side.turn": { frame: "thorax", local: [1, 0, 0] },
  "trunk.chest.side.twin.axis": { frame: "thorax", local: [0, 0, 1] },
  "trunk.chest.side.twin.turn": { frame: "thorax", local: [-1, 0, 0] },
  "trunk.fold.axis": { frame: "thorax", local: [-0.7317, 0, -0.6816] },
  "trunk.fold.turn": { frame: "thorax", local: [0.6816, 0, -0.7317] },
  "trunk.fold.twin.axis": { frame: "thorax", local: [-0.7317, 0, 0.6816] },
  "trunk.fold.twin.turn": { frame: "thorax", local: [-0.6816, 0, -0.7317] },
  "trunk.head.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.head.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.crown.axis": { frame: "head", local: [1, 0, 0] },
  "trunk.frontalVault.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.crown.turn": { frame: "head", local: [0, 0, 1] },
  "trunk.collar.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.collar.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.face.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.face.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.nasal-sidewalls.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.mouth.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.vermilion.axis": { frame: "head", local: [1, 0, 0] },
  "trunk.mouth.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.navel.axis": { frame: "pelvis", local: [-1, 0, 0] },
  "trunk.navel.turn": { frame: "pelvis", local: [0, 0, -1] },
  "trunk.eyes.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.eyes.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.upperLid.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.upperLid.twin.axis": { frame: "head", local: [-1, 0, 0] },
  "trunk.chin.axis": { frame: "head", local: [-0.70711, 0.70711, 0] },
  "trunk.chin.turn": { frame: "head", local: [0, 0, -1] },
  "trunk.shoulder.axis": { frame: "thorax", local: [0, -1, 0] },
  "trunk.shoulder.twin.axis": { frame: "thorax", local: [0, -1, 0] },
  "arm.up": { frame: "thorax", local: [0.9998, -0.0212, 0] },
  "arm.hollow.0.axis": {
    frame: "thorax",
    local: [-0.04714, 0.98995, 0.13334],
    note: "window 2 to 96 mm runs from the thorax to the humerus; its middle at 49 mm lies on the thorax",
  },
  "arm.hollow.0.turn": {
    frame: "thorax",
    local: [0.9988852454272917, 0.047043744259454574, 0.0038926332617188718],
    note: "window 2 to 96 mm runs from the thorax to the humerus; its middle at 49 mm lies on the thorax",
  },
  "arm.hollow.1.axis": {
    frame: "humerus",
    local: [-0.0772089069339165, -0.038389198491451115, 0.9962801958933308],
    note: "window 204 to 310 mm runs from the humerus to the forearm; its middle at 257 mm lies on the humerus",
  },
  "arm.hollow.1.turn": {
    frame: "humerus",
    local: [0.9830307598673831, 0.1638434222187679, 0.08249762511853184],
    note: "window 204 to 310 mm runs from the humerus to the forearm; its middle at 257 mm lies on the humerus",
  },
  "arm.fore.axis": {
    frame: "forearm",
    local: [-0.12363697875583601, 0.13586346620072087, 0.9829827572933587],
  },
  "arm.fore.turn": {
    frame: "forearm",
    local: [0.9923041196664164, 0.010152893022966736, 0.12340766935779326],
  },
  "arm.hand.axis": {
    frame: "forearm",
    local: [-0.12363697875583601, 0.13586346620072087, 0.9829827572933587],
    note: "window 400 to 575 mm runs from the forearm to the hand; its middle at 487.5 mm lies on the forearm",
  },
  "arm.hand.turn": {
    frame: "forearm",
    local: [0.9923041196664164, 0.010152893022966736, 0.12340766935779326],
    note: "window 400 to 575 mm runs from the forearm to the hand; its middle at 487.5 mm lies on the forearm",
  },
  "hand.up": { frame: "thorax", local: [0.9998, -0.0212, 0] },
  "hand.hollow.0.axis": {
    frame: "hand",
    local: [-0.9882296983462031, -0.05696617796621972, 0.14195048987056577],
    note: "window 480 to 575 mm runs from the forearm to the hand; its middle at 527.5 mm lies on the hand",
  },
  "hand.hollow.0.turn": {
    frame: "hand",
    local: [0.13934102527425735, 0.047458241164047676, 0.9891065635315202],
    note: "window 480 to 575 mm runs from the forearm to the hand; its middle at 527.5 mm lies on the hand",
  },
  "hand.hand.axis": {
    frame: "hand",
    local: [0.2053612687715829, 0.05107441175865396, 0.9773479538281301],
    note: "window 452 to 575 mm runs from the forearm to the hand; its middle at 513.5 mm lies on the hand",
  },
  "hand.hand.turn": {
    frame: "hand",
    local: [0.9766448262755635, 0.05376323475190875, -0.20802499344594544],
    note: "window 452 to 575 mm runs from the forearm to the hand; its middle at 513.5 mm lies on the hand",
  },
  "hand.palm.axis": {
    frame: "hand",
    local: [-0.9724434279743086, -0.13636765038662296, 0.18907870270764868],
  },
  "hand.palm.turn": {
    frame: "hand",
    local: [0.18784910490968024, 0.021931618913805073, 0.9819530120512137],
  },
  "leg.up": {
    frame: "femur",
    local: [0.9971148883923973, 0.036928497905667504, -0.06631881624884502],
  },
  "leg.hollow.0.axis": {
    frame: "femur",
    local: [0.9089442007602103, 0.02536787138485368, 0.4161502608503133],
  },
  "leg.hollow.0.turn": {
    frame: "femur",
    local: [0.41654458474266276, -0.012667660455012147, -0.9090270289161698],
  },
  "leg.hollow.1.axis": {
    frame: "femur",
    local: [0.9090462388017432, 0.017499556683896376, 0.41631881945964333],
    note: "window 366 to 508 mm runs from the femur to the tibia; its middle at 437 mm lies on the femur",
  },
  "leg.hollow.1.turn": {
    frame: "femur",
    local: [0.41658351620962614, -0.015525584235857037, -0.9089648674489897],
    note: "window 366 to 508 mm runs from the femur to the tibia; its middle at 437 mm lies on the femur",
  },
  "leg.hollow.2.axis": {
    frame: "foot",
    local: [0.3994527677397524, 0.8627299999999996, 0.31005110295732075],
    note: "window 766 to 960 mm runs from the tibia to the foot; its middle at 863 mm lies on the foot",
  },
  "leg.hollow.2.turn": {
    frame: "foot",
    local: [0.1782510757385275, 0.2586575405566954, -0.9493802350540159],
    note: "window 766 to 960 mm runs from the tibia to the foot; its middle at 863 mm lies on the foot",
  },
  "leg.sole.axis": { frame: "foot", local: [0, 0.9999999999999994, 0] },
  "auricle.up": {
    frame: "ear",
    local: [0.9856313313093005, -0.14447723124684295, -0.0875054763583496],
  },
  "auricle.radius.axis": {
    frame: "ear",
    local: [0.9856313313093005, -0.14447723124684295, -0.0875054763583496],
  },
  "auricle.radius.turn": {
    frame: "ear",
    local: [-0.1402802148254791, -0.988725234944697, 0.05238197315938678],
  },
  "auricle.pole.axis": {
    frame: "ear",
    local: [0.09408687512067143, 0.03935402691973933, 0.9947858666543405],
  },
  "auricle.height.axis": {
    frame: "ear",
    local: [0.09408687512067143, 0.03935402691973933, 0.9947858666543405],
  },
  "auricle.tilt.axis": {
    frame: "head",
    local: [0, 0, -1],
  },
  "nose.up": {
    frame: "nose",
    local: [0.07974522228289005, 0.996815278536125, 0],
  },
  "nose.floor.axis": {
    frame: "nose",
    local: [0.07974522228289005, 0.996815278536125, 0],
  },
  "nose.under.axis": {
    frame: "nose",
    local: [0.07974522228289005, 0.996815278536125, 0],
  },
  "nose.side.axis": {
    frame: "nose",
    local: [-0.07974522228289005, -0.996815278536125, 0],
  },
  "nose.side.turn": { frame: "nose", local: [0, 0, 1] },
  "breast.up": {
    frame: "breast",
    local: [0.09290650853366966, 0.9956748368177653, 0],
  },
  "finger.middle.up": {
    frame: "middle.proximal",
    local: [-0.029108860236316814, -0.5852143122955751, 0.8103560223384285],
  },
  "finger.ring.up": {
    frame: "ring.proximal",
    local: [-0.005622111745132287, -0.44637016919239636, 0.894830745959635],
  },
  "finger.index.up": {
    frame: "index.proximal",
    local: [-0.04479372216513702, -0.6392862883613419, 0.7676630536685817],
  },
  "finger.pinky.up": {
    frame: "pinky.proximal",
    local: [-0.06172966141828426, -0.32298006781274374, 0.944390451400722],
  },
  "finger.thumb.up": {
    frame: "thumb.metacarpal",
    local: [-0.9137616864517868, 0.36151725376067667, -0.185323650962647],
  },
  "toe.big.up": {
    frame: "bigtoe.proximal",
    local: [-0.12340757160953904, 0.9923560708079712, 0],
  },
  "toe.index.up": {
    frame: "indextoe.proximal",
    local: [-0.1797045244987916, 0.983720633043072, 0],
  },
  "toe.middle.up": {
    frame: "middletoe.proximal",
    local: [-0.259444887546048, 0.9657579149694904, 0],
  },
  "toe.ring.up": {
    frame: "ringtoe.proximal",
    local: [-0.22202489426574123, 0.975040997254108, 0],
  },
  "toe.little.up": {
    frame: "littletoe.proximal",
    local: [-0.1775537855637081, 0.9841110980128186, 0],
  },
  "axilla.up": { frame: "thorax", local: [0, 1, 0] },
  "nostril.up": {
    frame: "nose",
    local: [0.996815278536125, -0.07974522228289005, 0],
  },
  "vault.up": { frame: "thorax", local: [0, 1, 0] },
  "leg.fan.up": { frame: "foot", local: [0, -0.9999999999999994, 0] },
};
