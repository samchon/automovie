import type {
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

/**
 * f1's placing, re-based: the chain of its segment frames and every quantity that places a part, each in the frame of the segment it
 * belongs to. This table is the one source of where f1's parts stand; `AutoMovieHumanF1Placement` maps it through the chain to the
 * figure's frame at a pose, and `AutoMovieHumanF1Joints`, `AutoMovieHumanF1Landmarks` and every family's placing fields read it at the
 * reference pose.
 *
 * Generated data, never edited by hand: `test/src/reference-conics/FamilyConicRebase.ts` (from `test/`: `pnpm conic:build`, then
 * `node .shots/esbuild/FamilyConicRebase.cjs --tables`) wrote it from the world tables of step 1 (`2ad771f825`): the chain is
 * `AutoMovieHumanSegmentFrame.chain` of the frames `AutoMovieHumanF1Frames.segments` builds by its written rules, a point is
 * `A^T (p - o)` and a direction `A^T d` in its segment's reference frame. Which segment each belongs to is declared, with its basis,
 * in that tool (`frameOf`, `LEGS`, `TRUNK`); a `note` says how a relief's window lies on its course when it crosses a joint.
 *
 * Every number is written at full double precision, JavaScript's shortest form that reads back the same double, because the round
 * trip to the reference pose must be exact within rounding and a shortened number would add its own error: the tool enters a value
 * only when it returns through the chain within 1e-12 mm of its world value for a point and 1e-14 for a direction, and its
 * receipt lists each return. The reference pose is the chain's rotations and nothing else; identity rotations give the neutral body.
 *
 * A component under 1e-9 mm (a point, a chain offset) or 1e-12 (a direction, a rotation entry) is written as 0 and nothing else is
 * rounded: a number that is zero by its definition, such as a joint centre in the segment whose origin it is, leaves the formula as
 * rounding noise, and step 3 reads its laws here. The thresholds stand far below any datum's resolution (0.01 mm; 1e-5 for a
 * relief's axis) and far above the double rounding of a 2,000 mm figure (about 4e-13 mm), and a zeroed entry is accepted only
 * while it still returns within the bounds above.
 *
 * Millimetres; directions are as their sources wrote them (a relief's `axis` is rounded to 1e-5, so it is unit only to that).
 */
export namespace AutoMovieHumanF1Placing {
  /** The chain, parent first: each segment's origin in its parent's frame, mm, and its reference rotation `A_parent^T A_child` by rows. */
  export const CHAIN: IAutoMovieHumanSegmentJoint[] = [
    {
      name: "pelvis",
      parent: null,
      offset: [25.37, 904.79, 0],
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    {
      name: "thorax",
      parent: "pelvis",
      offset: [17.779999999999998, 510.71000000000004, 0],
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    {
      name: "head",
      parent: "thorax",
      offset: [-21.599999999999998, 147.5, 0],
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    {
      name: "ear",
      parent: "head",
      offset: [0, 0, 73.44],
      rotation: [
        [0.8024140353476921, -0.21192360402691973, 0.5578710441789156],
        [0.3104783822632613, 0.9465920979869081, -0.08698605736514083],
        [-0.5096419233385538, 0.24300573261753466, 0.8253564829155912],
      ],
    },
    {
      name: "nose",
      parent: "head",
      offset: [99.03, -25, 0],
      rotation: [
        [0.996815278536125, -0.07974522228289005, 0],
        [0.07974522228289005, 0.996815278536125, 0],
        [0, 0, 1],
      ],
    },
    {
      name: "eye",
      parent: "head",
      offset: [69.2493531227112, 31.0150451660156, 31.5256661176682],
      rotation: [
        [0.972443203895813, -6.93889390390723e-18, -0.23313990477146],
        [0.0426257412267916, 0.983143926181201, 0.177795012859976],
        [0.229210081326524, -0.182833313192679, 0.956051629466357],
      ],
    },
    {
      name: "mouth",
      parent: "head",
      offset: [79.0725102742513, -41.028564453125, 0],
      rotation: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    {
      name: "breast",
      parent: "thorax",
      offset: [83.6537255903163, -154.30280474398978, 70.3985610212542],
      rotation: [
        [0.9801241863438762, -0.09145547593996267, -0.17604679850639024],
        [0.09290650853366966, 0.9956748368177653, 0],
        [0.17528536737514006, -0.01635589338775917, 0.9843817982549508],
      ],
    },
    {
      name: "humerus",
      parent: "thorax",
      offset: [-59.48, -62.27999999999997, 142.22],
      rotation: [
        [0.9978809150596534, -0.05608633416724521, 0.03298488258867935],
        [0.025611297520581323, 0.8045873452962291, 0.5932817755742028],
        [-0.059814219037124645, -0.5911797754565413, 0.8043188001608145],
      ],
    },
    {
      name: "forearm",
      parent: "humerus",
      offset: [-7.971871212142916, -268.01845795666213, 4.632587172409913],
      rotation: [
        [-0.06328634642398698, -0.45320463502910174, 0.8891571273652603],
        [-0.11752169401464813, 0.8881285067417481, 0.44431566138118506],
        [-0.9910517089396649, -0.07637613698539109, -0.109467784790587],
      ],
    },
    {
      name: "hand",
      parent: "forearm",
      offset: [-1.6470632431639842, -240.44496914953962, 33.02549762456205],
      rotation: [
        [0.9404337130392817, 0.08925440560256298, -0.3280519508548656],
        [-0.049799885966088364, 0.9906804849870025, 0.12677597573547744],
        [0.33630998013278557, -0.10288745184156783, 0.9361141861528616],
      ],
    },
    {
      name: "index.proximal",
      parent: "hand",
      offset: [14.194834241487818, -78.95077237592739, 23.564157572490938],
      rotation: [
        [0.9054574677887894, -0.4244357917781848, -0.001016210184147659],
        [0.42443700831279174, 0.9054548725383207, 0.002167895546472731],
        [0, -0.0023942544223164025, 0.9999971337687731],
      ],
    },
    {
      name: "index.middle",
      parent: "index.proximal",
      offset: [0, -40.93627608857461, 0],
      rotation: [
        [0.9800833962106403, -0.19818186514737643, 0.012668259506493612],
        [0.19858634513031542, 0.9780871657290433, -0.06252167435306041],
        [0, 0.06379219829128015, 0.9979632034484871],
      ],
    },
    {
      name: "index.distal",
      parent: "index.middle",
      offset: [0, -20.901275080721682, 0],
      rotation: [
        [0.9973091113709815, -0.07330695037761438, -0.0007920875946996475],
        [0.07331122953834351, 0.9972508986522601, 0.01077537752636799],
        [0, -0.01080445110097848, 0.9999416302146875],
      ],
    },
    {
      name: "middle.proximal",
      parent: "hand",
      offset: [5.050283395925838, -79.83850285130373, 3.119262746739924],
      rotation: [
        [0.9156183827316045, -0.40113938634891977, 0.02702165656604627],
        [0.4020484761865927, 0.913548036949367, -0.0615386624976275],
        [0, 0.06720994647796005, 0.9977388551592193],
      ],
    },
    {
      name: "middle.middle",
      parent: "middle.proximal",
      offset: [0, -44.018062201782556, 0],
      rotation: [
        [0.9409970082112052, -0.3379651920958626, 0.017440168266612543],
        [0.3384148793087578, 0.9397466071566493, -0.04849416253535789],
        [0, 0.05153487430054977, 0.9986711955047199],
      ],
    },
    {
      name: "middle.distal",
      parent: "middle.middle",
      offset: [0, -26.98885881248038, 0],
      rotation: [
        [0.9995203073475265, 0.030960137259545523, 0.0007906331490487029],
        [-0.030970230866208814, 0.9991945504980562, 0.02551656432753676],
        [0, -0.02552881031026899, 0.9996740868123681],
      ],
    },
    {
      name: "ring.proximal",
      parent: "hand",
      offset: [6.845692009163091, -72.1672242171552, -15.665888091855177],
      rotation: [
        [0.9297794976514903, -0.3583819636274959, 0.08409788281189369],
        [0.36811694574814513, 0.9051911517730146, -0.21241208300118142],
        [0, 0.22845425559254476, 0.9735546482358637],
      ],
    },
    {
      name: "ring.middle",
      parent: "ring.proximal",
      offset: [0, -37.09925336175914, 0],
      rotation: [
        [0.9065422269758996, -0.4220174570183828, 0.009080566134018697],
        [0.4221151391617894, 0.9063324430103314, -0.019501590636340715],
        [0, 0.021512059842369802, 0.9997685888651127],
      ],
    },
    {
      name: "ring.distal",
      parent: "ring.middle",
      offset: [0, -29.456505223804196, 0],
      rotation: [
        [0.9999974431287173, -0.0022598542198592753, -0.00008243137849930915],
        [0.0022613571206638317, 0.9993328435623283, 0.0364520787007178],
        [0, -0.03645217190422932, 0.9993353987343111],
      ],
    },
    {
      name: "pinky.proximal",
      parent: "hand",
      offset: [14.194834241487822, -66.17997028510763, -32.268676978130955],
      rotation: [
        [0.8938500761062291, -0.41940441702376874, 0.1585306797621242],
        [0.44836596820553676, 0.8361131233406462, -0.3160424078073396],
        [0, 0.35357429199321316, 0.9354064464399945],
      ],
    },
    {
      name: "pinky.middle",
      parent: "pinky.proximal",
      offset: [0, -26.56510681326161, 0],
      rotation: [
        [0.9402286685505282, -0.3403696621452056, -0.0108877879690846],
        [0.34054375759320726, 0.9397479974836666, 0.03006077826233831],
        [0, -0.03197177374806119, 0.9994887721647517],
      ],
    },
    {
      name: "pinky.distal",
      parent: "pinky.middle",
      offset: [0, -16.725145739275327, 0],
      rotation: [
        [0.99938375643258, -0.03505178706412285, -0.0018653692173523917],
        [0.03510138713363982, 0.9979715756659205, 0.05310957337594032],
        [0, -0.05314232199002454, 0.9985869484494119],
      ],
    },
    {
      name: "thumb.metacarpal",
      parent: "hand",
      offset: [18.63262791369387, -19.055524639986977, 20.62397288896311],
      rotation: [
        [0.2708154075801319, -0.4585975567053904, 0.8463730241454139],
        [-0.43036973043995586, 0.7287861079370909, 0.5325905594346813],
        [-0.8610696314109834, -0.5084870596797457, 0],
      ],
    },
    {
      name: "thumb.proximal",
      parent: "thumb.metacarpal",
      offset: [0, -43.4004182007501, 0],
      rotation: [
        [0.9397206561666204, -0.3419431069253723, 0],
        [0.3419418704578052, 0.9397172581331754, 0.002689236784737703],
        [-0.0009195659814311974, -0.0025271313559411396, 0.99999638399622],
      ],
    },
    {
      name: "thumb.distal",
      parent: "thumb.proximal",
      offset: [0, -24.959899839542604, 0],
      rotation: [
        [0.9867095985666343, -0.16249359401672278, 0],
        [0.16244834610973197, 0.9864348397712924, -0.023597494180460424],
        [0.0038344416391717095, 0.02328387400998061, 0.9997215403643172],
      ],
    },
    {
      name: "femur",
      parent: "pelvis",
      offset: [0, 0, 96.64],
      rotation: [
        [0.9971148883923973, 0.036928497905667504, -0.06631881624884502],
        [-0.03527537488432288, 0.9990412428782324, 0.025927648468131836],
        [0.06721270172361353, -0.023513423203516057, 0.9974615639994681],
      ],
    },
    {
      name: "tibia",
      parent: "femur",
      offset: [7.801796195206005, -438.3361148535794, 9.683418363267487],
      rotation: [
        [0.999999984411198, 0.0001765716252613938, -2.5362830967379235e-7],
        [-0.0001765288522836521, 0.9997873620900277, 0.02062036475495565],
        [0.000003894545696950247, -0.020620364388736163, 0.9997873776745273],
      ],
    },
    {
      name: "foot",
      parent: "tibia",
      offset: [0, -392.8325518589313, 0],
      rotation: [
        [0.9981326624139735, -0.0354516329619996, -0.04974303913835633],
        [0.03305220907606873, 0.99828794264694, -0.04825696883281684],
        [0.051368664549355625, 0.04652273945144761, 0.9975955568347065],
      ],
    },
    {
      name: "bigtoe.proximal",
      parent: "foot",
      offset: [144.3094564580166, -55.56999999999999, -19.333721234977222],
      rotation: [
        [0.981716949615086, 0.12208451011065127, -0.1460383621843677],
        [-0.12340757160953911, 0.9923560708079717, 0],
        [0.14492205528451066, 0.01802223963900717, 0.9892789276895101],
      ],
    },
    {
      name: "bigtoe.distal",
      parent: "bigtoe.proximal",
      offset: [28.766468326855833, 0, 0],
      rotation: [
        [0.9886619231895355, -0.011148645640995087, -0.14974414624799326],
        [0.011275782569693414, 0.9999364263429154, 0],
        [0.14973462646498925, -0.0016884824341767413, 0.9887247800396526],
      ],
    },
    {
      name: "indextoe.proximal",
      parent: "foot",
      offset: [140.6014994664652, -53.489999999999995, 5.036441976392656],
      rotation: [
        [0.9705615518138186, 0.17730064441768695, -0.16301765435015092],
        [-0.1797045244987917, 0.9837206330430726, 0],
        [0.1603638301345272, 0.029295010059902257, 0.9866231521559663],
      ],
    },
    {
      name: "indextoe.distal",
      parent: "indextoe.proximal",
      offset: [28.936388855556963, 0, 0],
      rotation: [
        [0.9779497491593493, 0.20760499903967733, 0.022681545205331777],
        [-0.20765842110754554, 0.9782014006037416, 0],
        [-0.022187119287712637, -0.004710013865618631, 0.9997427406623661],
      ],
    },
    {
      name: "middletoe.proximal",
      parent: "foot",
      offset: [139.6749483732558, -54.8, 21.980759698616595],
      rotation: [
        [0.950577648343522, 0.25536680285562346, -0.17660671127960056],
        [-0.25944488754604816, 0.9657579149694909, 0],
        [0.17055932925500597, 0.04581970834781337, 0.9842814991307127],
      ],
    },
    {
      name: "middletoe.distal",
      parent: "middletoe.proximal",
      offset: [23.319017989615237, 0, 0],
      rotation: [
        [0.9876493049945039, 0.1188228532778673, 0.10212727296260976],
        [-0.11944740306240789, 0.9928405299450898, 0],
        [-0.1013960958100443, -0.012198837537229418, 0.9947713406191494],
      ],
    },
    {
      name: "ringtoe.proximal",
      parent: "foot",
      offset: [132.6586314568336, -56.08, 35.775037386423506],
      rotation: [
        [0.9520758295220667, 0.2167955357548061, -0.21575752713788487],
        [-0.22202489426574135, 0.9750409972541085, 0],
        [0.21037243442560355, 0.047903542149826686, 0.9764469721819741],
      ],
    },
    {
      name: "ringtoe.distal",
      parent: "ringtoe.proximal",
      offset: [20.988637402175502, 0, 0],
      rotation: [
        [0.9612694115254439, 0.23131766394889464, 0.14984410836183443],
        [-0.23395914802492296, 0.9722464281525812, 0],
        [-0.14568539913450188, -0.03505739992888905, 0.9887096354285453],
      ],
    },
    {
      name: "littletoe.proximal",
      parent: "foot",
      offset: [122.71193605142108, -59.78, 49.48109993231702],
      rotation: [
        [0.9771564517022612, 0.17629902501666256, -0.11867570381009174],
        [-0.1775537855637082, 0.9841110980128192, 0],
        [0.11679007718399347, 0.02107132046591917, 0.9929330678979218],
      ],
    },
    {
      name: "littletoe.distal",
      parent: "littletoe.proximal",
      offset: [15.206659725265109, 0, 0],
      rotation: [
        [0.9573830469238892, 0.2362978853133023, 0.16607531682701],
        [-0.2396255482466228, 0.9708653854307018, 0],
        [-0.16123677648178097, -0.039795888844903836, 0.986113071174299],
      ],
    },
  ];

  /** Every datum and course centre: a joint centre reads `[0, 0, 0]` in the segment whose origin it is; a polyline's centres are `<name>.<index>`. */
  export const POINTS: Record<string, IAutoMovieHumanF1Placing.IPlaced> = {
    upperarm: { frame: "humerus", local: [0, 0, 0] },
    lowerarm: { frame: "forearm", local: [0, 0, 0] },
    hand: { frame: "hand", local: [0, 0, 0] },
    thigh: { frame: "femur", local: [0, 0, 0] },
    calf: { frame: "tibia", local: [0, 0, 0] },
    foot: { frame: "foot", local: [0, 0, 0] },
    index1: { frame: "index.proximal", local: [0, 0, 0] },
    index2: { frame: "index.middle", local: [0, 0, 0] },
    index3: { frame: "index.distal", local: [0, 0, 0] },
    middle1: { frame: "middle.proximal", local: [0, 0, 0] },
    middle2: { frame: "middle.middle", local: [0, 0, 0] },
    middle3: { frame: "middle.distal", local: [0, 0, 0] },
    ring1: { frame: "ring.proximal", local: [0, 0, 0] },
    ring2: { frame: "ring.middle", local: [0, 0, 0] },
    ring3: { frame: "ring.distal", local: [0, 0, 0] },
    pinky1: { frame: "pinky.proximal", local: [0, 0, 0] },
    pinky2: { frame: "pinky.middle", local: [0, 0, 0] },
    pinky3: { frame: "pinky.distal", local: [0, 0, 0] },
    thumb1: { frame: "thumb.metacarpal", local: [0, 0, 0] },
    thumb2: { frame: "thumb.proximal", local: [0, 0, 0] },
    thumb3: { frame: "thumb.distal", local: [0, 0, 0] },
    bigtoe1: { frame: "bigtoe.proximal", local: [0, 0, 0] },
    bigtoe2: { frame: "bigtoe.distal", local: [0, 0, 0] },
    indextoe1: { frame: "indextoe.proximal", local: [0, 0, 0] },
    indextoe2: { frame: "indextoe.distal", local: [0, 0, 0] },
    middletoe1: { frame: "middletoe.proximal", local: [0, 0, 0] },
    middletoe2: { frame: "middletoe.distal", local: [0, 0, 0] },
    ringtoe1: { frame: "ringtoe.proximal", local: [0, 0, 0] },
    ringtoe2: { frame: "ringtoe.distal", local: [0, 0, 0] },
    littletoe1: { frame: "littletoe.proximal", local: [0, 0, 0] },
    littletoe2: { frame: "littletoe.distal", local: [0, 0, 0] },
    indexPad: { frame: "index.distal", local: [0, -22.453609954748906, 0] },
    middlePad: { frame: "middle.distal", local: [0, -21.926515911106407, 0] },
    ringPad: { frame: "ring.distal", local: [0, -19.65454654780921, 0] },
    pinkyPad: { frame: "pinky.distal", local: [0, -21.35671323027022, 0] },
    thumbPad: { frame: "thumb.distal", local: [0, -27.38114132025905, 0] },
    bigtoePad: { frame: "bigtoe.distal", local: [27.43217454012729, 0, 0] },
    indextoePad: { frame: "indextoe.distal", local: [27.78802080033791, 0, 0] },
    middletoePad: {
      frame: "middletoe.distal",
      local: [24.27355350994187, 0, 0],
    },
    ringtoePad: { frame: "ringtoe.distal", local: [20.247063984687003, 0, 0] },
    littletoePad: {
      frame: "littletoe.distal",
      local: [18.457134122068034, 0, 0],
    },
    axisFloor: { frame: "pelvis", local: [-25.37, -124.78999999999996, 0] },
    axisCrown: { frame: "head", local: [-21.55, 142, 0] },
    footBall: {
      frame: "foot",
      local: [133.52325668883222, -54.69000000000031, 7.006969616616802],
    },
    armpit: { frame: "thorax", local: [-68.15, -139.5, 151] },
    armRoot: { frame: "thorax", local: [-55.15, -115.5, 121] },
    armTurn: { frame: "thorax", local: [-55.15, -115.5, 203] },
    "helix.0": {
      frame: "ear",
      local: [0.9376622073767451, 15.025129217183776, -5.589488491068543],
    },
    "helix.1": {
      frame: "ear",
      local: [1.6756936841377579, 23.600971060139795, -1.6007234912327988],
    },
    "helix.2": {
      frame: "ear",
      local: [1.3012077748914788, 35.15634574979207, 0.8359496681214882],
    },
    "helix.3": {
      frame: "ear",
      local: [-8.587744162036216, 40.13304664083819, 0.7278856584098499],
    },
    "helix.4": {
      frame: "ear",
      local: [-18.588039526178576, 38.65884953826587, 0.8389511016402356],
    },
    "helix.5": {
      frame: "ear",
      local: [-24.356790160568714, 31.149972400384, 1.4262161579983257],
    },
    "helix.6": {
      frame: "ear",
      local: [-26.100763916034587, 22.239291263065578, 0.5496791027168886],
    },
    "helix.7": {
      frame: "ear",
      local: [-25.416977624818394, 15.091249381640221, 2.2283492815591757],
    },
    "helix.8": {
      frame: "ear",
      local: [-23.73968610978664, 8.909579134577571, 3.0243682073290774],
    },
    "helix.9": {
      frame: "ear",
      local: [-20.55770721541718, -0.8908985748486331, 3.1494561077298364],
    },
    "helix.10": {
      frame: "ear",
      local: [-14.43927352982137, -7.710035022824171, 2.513730271493831],
    },
    "plate.0": {
      frame: "ear",
      local: [-5.144569622048889, -24.750670740226102, -0.2996686717142625],
    },
    "plate.1": {
      frame: "ear",
      local: [-7.755732495994572, -11.47944952644965, -3.153878884844601],
    },
    "plate.2": {
      frame: "ear",
      local: [-19.2321475590552, 8.605256839194956, -9.49000289769267],
    },
    "plate.3": {
      frame: "ear",
      local: [-13.89869896567742, 21.81374866617944, -7.662417124526168],
    },
    "plate.4": {
      frame: "ear",
      local: [-5.144569622048891, 46.02955248632214, -0.2996686717142616],
    },
    "antihelix.0": {
      frame: "ear",
      local: [-15.073947320580924, 1.0647324431117409, -5.4292317136899495],
    },
    "antihelix.1": {
      frame: "ear",
      local: [-15.806184793726263, 4.495916874710212, -2.8933291762730002],
    },
    "antihelix.2": {
      frame: "ear",
      local: [-18.316652322065302, 11.423275643142164, 0.3018630374418745],
    },
    "antihelix.3": {
      frame: "ear",
      local: [-17.77108160310989, 18.073438337506907, -0.10763510553064748],
    },
    "antihelix.4": {
      frame: "ear",
      local: [-16.06165427420967, 25.433968952569884, -0.12878390998095135],
    },
    "antihelix.5": {
      frame: "ear",
      local: [-11.538888331059695, 30.118328295980916, -1.9865690873576263],
    },
    "antihelix.6": {
      frame: "ear",
      local: [-10.294035134487327, 31.570428830773455, -3.583987177852128],
    },
    noseRoot: {
      frame: "nose",
      local: [-11.10452220289243, 18.945869909969005, 0],
    },
    noseTip: {
      frame: "nose",
      local: [20.79356671026357, 16.394022796916524, 0],
    },
    conchaRoot: {
      frame: "ear",
      local: [-9.434009588960976, 3.636354736777111, 5.89851568648512],
    },
    conchaTip: {
      frame: "ear",
      local: [5.855248111195641, -3.653817241748929, -18.862178800982615],
    },
    breastRoot: { frame: "breast", local: [-30.000000000000014, 0, 0] },
    breastTip: { frame: "breast", local: [7.995185221288199, 0, 0] },
    nostrilRoot: {
      frame: "nose",
      local: [6.690624149534474, 1.872417819202348, 7.7],
    },
    nostrilTip: {
      frame: "nose",
      local: [0.31100636690327543, 22.44668516818797, 7.7],
    },
    handEnd: {
      frame: "middle.proximal",
      local: [0.3704110771602309, -39.81059309391737, -3.870332433326309],
    },
    footEnd: {
      frame: "foot",
      local: [172.24227053322625, -62.3994913734707, 13.44138564917235],
    },
    indexEnd: { frame: "index.distal", local: [0, -26.45360995474886, 0] },
    middleEnd: { frame: "middle.distal", local: [0, -25.92651591110644, 0] },
    ringEnd: { frame: "ring.distal", local: [0, -23.65454654780921, 0] },
    pinkyEnd: { frame: "pinky.distal", local: [0, -25.356713230270266, 0] },
    thumbEnd: { frame: "thumb.distal", local: [0, -31.38114132025901, 0] },
    bigtoeEnd: { frame: "bigtoe.distal", local: [31.432174540127285, 0, 0] },
    indextoeEnd: {
      frame: "indextoe.distal",
      local: [31.788020800337915, 0, 0],
    },
    middletoeEnd: {
      frame: "middletoe.distal",
      local: [28.27355350994186, 0, 0],
    },
    ringtoeEnd: { frame: "ringtoe.distal", local: [24.247063984687006, 0, 0] },
    littletoeEnd: {
      frame: "littletoe.distal",
      local: [22.45713412206803, 0, 0],
    },
    "axilla.0": { frame: "thorax", local: [-27.15, -128.5, 147.5] },
    "axilla.1": { frame: "thorax", local: [-68.15, -153.5, 150.5] },
    "axilla.2": { frame: "thorax", local: [-88.15, -146, 151] },
    "axilla.3": { frame: "thorax", local: [-99.15, -132.5, 151.5] },
    "vault.0": { frame: "thorax", local: [-27.15, -125.5, 149.5] },
    "vault.1": { frame: "thorax", local: [-44.15, -139.5, 148.5] },
    breastFan: { frame: "thorax", local: [55.85, -170.5, 110] },
    epicondyleLateral: {
      frame: "humerus",
      local: [0, -267.6876724967439, 37.483224157961885],
    },
    epicondyleMedial: {
      frame: "humerus",
      local: [0, -268.98494921969893, -37.48322415796197],
    },
    styloidRadial: {
      frame: "forearm",
      local: [4.123977442288435, -236.4245469492514, 62.59627872243439],
    },
    styloidUlnar: {
      frame: "forearm",
      local: [4.123977442288435, -244.0009730198694, 7.454138140149595],
    },
    femoralEpicondyleLateral: {
      frame: "femur",
      local: [0, -437.4966875828202, 53.88975091851997],
    },
    femoralEpicondyleMedial: {
      frame: "femur",
      local: [0, -439.87449829006886, -53.889750918519965],
    },
    pternion: {
      frame: "foot",
      local: [-46.83230884996412, -53.60000000000031, 5.036441976392659],
    },
    suprasternale: { frame: "thorax", local: [0, 0, 0] },
    pronasale: {
      frame: "nose",
      local: [17.454235527167555, 17.413565463803273, 0],
    },
    nasion: { frame: "nose", local: [0, 60.693291227284746, 0] },
    subnasale: { frame: "nose", local: [0, 0, 0] },
    alarBase: { frame: "nose", local: [-8.35391081850813, 7.69067713971194, 18.1908328465789] },
    globe: { frame: "eye", local: [0, 0, 0] },
    endocanthion: { frame: "eye", local: [6.57102299172023, -3.32723403124205, -18.7580410755942] },
    exocanthion: { frame: "eye", local: [6.57102299172023, -3.32723403124205, 15.760573648777] },
    stomion: { frame: "mouth", local: [12.75, 0, 0] },
    cheilion: { frame: "mouth", local: [4.24253527323405, -2.70889282226563, 22.1338272094727] },
    labraleInferius: { frame: "mouth", local: [18.7264474080627, -10, 0] },
    sublabiale: { frame: "mouth", local: [9.18127794675686, -18, 0] },
    pogonion: { frame: "mouth", local: [10.010118524355, -25, 0] },
    cervical: { frame: "head", local: [38.2334001674413, -86.1733218532584, 0] },
    metacarpalBase: {
      frame: "hand",
      local: [5.050283395925881, -28.2276803428414, 3.1192627467399356],
    },
    tragion: { frame: "ear", local: [0, 0, 0] },
  };

  /** Every placing direction: a family's `<family>.up` in its course's first segment, a relief's `<relief>.axis` and `<relief>.turn` in its window's segment. */
  export const DIRECTIONS: Record<string, IAutoMovieHumanF1Placing.IPlaced> = {
    "trunk.up": { frame: "pelvis", local: [1, 0, 0] },
    "trunk.low.axis": { frame: "pelvis", local: [1, 0, 0] },
    "trunk.low.turn": { frame: "pelvis", local: [0, 0, 1] },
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
    "trunk.head.back.axis": { frame: "head", local: [1, 0, 0] },
    "trunk.head.back.turn": { frame: "head", local: [0, 0, 1] },
    "trunk.crown.axis": { frame: "head", local: [1, 0, 0] },
    "trunk.crown.turn": { frame: "head", local: [0, 0, 1] },
    "trunk.collar.axis": { frame: "head", local: [-1, 0, 0] },
    "trunk.collar.turn": { frame: "head", local: [0, 0, -1] },
    "trunk.face.axis": { frame: "head", local: [-1, 0, 0] },
    "trunk.face.turn": { frame: "head", local: [0, 0, -1] },
    "trunk.mouth.axis": { frame: "head", local: [-1, 0, 0] },
    "trunk.mouth.turn": { frame: "head", local: [0, 0, -1] },
    "trunk.navel.axis": { frame: "pelvis", local: [-1, 0, 0] },
    "trunk.navel.turn": { frame: "pelvis", local: [0, 0, -1] },
    "trunk.eyes.axis": { frame: "head", local: [-1, 0, 0] },
    "trunk.eyes.turn": { frame: "head", local: [0, 0, -1] },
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
    "plate.up": {
      frame: "ear",
      local: [-0.5096419233385538, 0.24300573261753466, 0.8253564829155912],
    },
    "helix.up": {
      frame: "ear",
      local: [-0.5096419233385538, 0.24300573261753466, 0.8253564829155912],
    },
    "antihelix.up": {
      frame: "ear",
      local: [-0.5096419233385538, 0.24300573261753466, 0.8253564829155912],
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
    "concha.up": {
      frame: "ear",
      local: [0.3104783822632613, 0.9465920979869081, -0.08698605736514083],
    },
    "nostril.up": {
      frame: "nose",
      local: [0.996815278536125, -0.07974522228289005, 0],
    },
    "vault.up": { frame: "thorax", local: [0, 1, 0] },
    "leg.fan.up": { frame: "foot", local: [0, -0.9999999999999994, 0] },
  };

  /** Every family's course as the names of its centres in `POINTS`. */
  export const COURSES: Record<string, string[]> = {
    trunk: ["axisFloor", "axisCrown"],
    arm: ["armRoot", "armTurn", "lowerarm", "hand", "middle1", "handEnd"],
    hand: ["armRoot", "armTurn", "lowerarm", "hand", "middle1", "handEnd"],
    leg: ["thigh", "calf", "foot", "footBall", "footEnd"],
    plate: ["plate.0", "plate.1", "plate.2", "plate.3", "plate.4"],
    helix: [
      "helix.0",
      "helix.1",
      "helix.2",
      "helix.3",
      "helix.4",
      "helix.5",
      "helix.6",
      "helix.7",
      "helix.8",
      "helix.9",
      "helix.10",
    ],
    antihelix: [
      "antihelix.0",
      "antihelix.1",
      "antihelix.2",
      "antihelix.3",
      "antihelix.4",
      "antihelix.5",
      "antihelix.6",
    ],
    nose: ["noseRoot", "noseTip"],
    breast: ["breastRoot", "breastTip"],
    concha: ["conchaRoot", "conchaTip"],
    nostril: ["nostrilRoot", "nostrilTip"],
    axilla: ["axilla.0", "axilla.1", "axilla.2", "axilla.3"],
    vault: ["vault.0", "vault.1"],
    "finger.index": ["index1", "index2", "index3", "indexEnd"],
    "finger.middle": ["middle1", "middle2", "middle3", "middleEnd"],
    "finger.ring": ["ring1", "ring2", "ring3", "ringEnd"],
    "finger.pinky": ["pinky1", "pinky2", "pinky3", "pinkyEnd"],
    "finger.thumb": ["thumb1", "thumb2", "thumb3", "thumbEnd"],
    "toe.big": ["bigtoe1", "bigtoe2", "bigtoeEnd"],
    "toe.index": ["indextoe1", "indextoe2", "indextoeEnd"],
    "toe.middle": ["middletoe1", "middletoe2", "middletoeEnd"],
    "toe.ring": ["ringtoe1", "ringtoe2", "ringtoeEnd"],
    "toe.little": ["littletoe1", "littletoe2", "littletoeEnd"],
  };
}
