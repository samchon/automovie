import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

import type { IHumanSurveyModel } from "./IHumanSurveyModel";

/**
 * Conditional means of named measurements in millimetres.
 *
 * Sources are Gordon et al. NATICK/TR-89/044 (1988) and NATICK/TR-15/007
 * (ANSUR II). The four public working files at
 * https://tools.openlab.psu.edu/publicData/ are ansurWomen.csv, ansurMen.csv,
 * ANSUR_II_FEMALE_Public.csv and ANSUR_II_MALE_Public.csv. No subject data is
 * retained. Each row names the source column. Inseam subtracts lateral
 * malleolus height from crotch height.
 *
 * Each sex has [intercept, mm/mm, mm/kg, RMSE mm, P95 absolute error mm].
 * Fit y = a + b * stature + c * mass by least squares over that working file
 * with mass divided by ten from survey units. Centre the predictors and solve
 * their two by two covariance system against the response covariances. Recover
 * the intercept from the means. Only the first three values predict the mean.
 *
 * For prediction error, leave out each zero-based row index modulo ten in turn
 * and predict it from the other nine folds. Summarize those residuals inside
 * the published support ellipse using the root mean square and nearest-rank
 * 95th absolute percentile. These describe within-survey prediction errors,
 * not an individual's measurement precision or cross-population accuracy.
 */
export const HUMAN_SURVEY_MODELS: Readonly<
  Partial<Record<keyof IAutoMovieHumanBodyAnatomy, IHumanSurveyModel>>
> = {
  neckCircumference: {
    survey: "ANSUR II",
    column: "neckcircumference",
    female: [
      305.8163677273915, -0.046851818118420624, 1.4799112979290316, 12.0205,
      24.0858,
    ],
    male: [
      407.755975366253, -0.08508354613880376, 1.628993081228396, 14.7238,
      28.7042,
    ],
  },
  upperArmLength: {
    survey: "ANSUR II",
    column: "acromionradialelength",
    female: [
      -18.5275200446088, 0.19450912028651168, 0.1914601595048131, 10.2543,
      20.2282,
    ],
    male: [
      -14.555991492647708, 0.195531408106948, 0.07489557037848342, 10.4888,
      20.6713,
    ],
  },
  forearmLength: {
    survey: "ANSUR II",
    column: "radialestylionlength",
    female: [
      -14.928643454777038, 0.1524518606838647, 0.11799557973146249, 10.9251,
      21.3145,
    ],
    male: [
      -13.028117629314048, 0.1591498371065102, 0.01648082696507932, 10.7539,
      21.3994,
    ],
  },
  wristCircumference: {
    survey: "ANSUR II",
    column: "wristcircumference",
    female: [
      80.86196849121217, 0.027946196789107036, 0.41944651040854997, 5.2436,
      10.4179,
    ],
    male: [
      97.50012414774615, 0.0252495925063617, 0.3984015799573189, 5.9448, 11.7302,
    ],
  },
  lowerThighCircumference: {
    survey: "ANSUR II",
    column: "lowerthighcircumference",
    female: [
      350.16317164920383, -0.09111579819606462, 2.935805724763924, 18.7518,
      37.2997,
    ],
    male: [
      344.18987287702055, -0.06576056032688747, 2.111544353810311, 14.7093,
      28.7774,
    ],
  },
  calfCircumference: {
    survey: "ANSUR II",
    column: "calfcircumference",
    female: [
      305.85437207196577, -0.0514144351768571, 2.2304378147182162, 16.8917,
      34.3369,
    ],
    male: [
      350.9622619259903, -0.06844722548667871, 1.888434698003434, 15.9576,
      31.4826,
    ],
  },
  biacromialBreadth: {
    survey: "ANSUR II",
    column: "biacromialbreadth",
    female: [
      131.98907043339548, 0.128292919469466, 0.36066887623147625, 14.6274,
      28.8733,
    ],
    male: [
      204.58906935684996, 0.09167949502095733, 0.5855401547409789, 14.4006,
      28.8246,
    ],
  },
  acromialHeight: {
    survey: "ANSUR II",
    column: "acromialheight",
    female: [
      -74.16300963089766, 0.8537131932380775, 0.28054200664959134, 13.3874,
      26.2702,
    ],
    male: [
      -91.80052336646102, 0.8526090620943791, 0.41126409481366794, 15.3681,
      30.5924,
    ],
  },
  cervicaleHeight: {
    survey: "ANSUR II",
    column: "cervicaleheight",
    female: [
      -84.59903860981707, 0.9060010847561033, 0.07183809512613408, 10.4850,
      20.4875,
    ],
    male: [
      -56.09050950160825, 0.8833229145985957, 0.25823778619433113, 10.7293,
      21.1495,
    ],
  },
  suprasternaleHeight: {
    survey: "ANSUR II",
    column: "suprasternaleheight",
    female: [
      -66.19880540587658, 0.843088248183677, 0.33857026606162915, 10.5387,
      20.5755,
    ],
    male: [
      -70.7773859783882, 0.8419361476921955, 0.35953600232914923, 10.8434,
      21.2467,
    ],
  },
  axillaHeight: {
    survey: "ANSUR II",
    column: "axillaheight",
    female: [
      -142.0867505378738, 0.8540901962929718, -0.14384431931193412, 13.9995,
      27.8222,
    ],
    male: [
      -155.98992767691485, 0.8499353222990845, -0.08882689099337354, 14.6308,
      28.5135,
    ],
  },
  hipBreadth: {
    survey: "ANSUR II",
    column: "hipbreadth",
    female: [
      262.4165380459267, -0.03156482365210387, 2.107830154952328, 14.7040,
      28.6202,
    ],
    male: [
      232.5651988414626, -0.006473704549588514, 1.4561677955873578, 12.6512,
      25.2869,
    ],
  },
  buttockDepth: {
    survey: "ANSUR II",
    column: "buttockdepth",
    female: [
      263.62649236566074, -0.11128492026395134, 2.221502383658018, 11.3605,
      22.4436,
    ],
    male: [
      259.03831113226147, -0.0980800249863675, 1.8598367228843193, 11.0168,
      21.6043,
    ],
  },
  bideltoidBreadth: {
    survey: "ANSUR II",
    column: "bideltoidbreadth",
    female: [
      386.7845674156804, -0.06265066037921159, 2.4434623816140637, 14.0113,
      27.5202,
    ],
    male: [
      433.46133331031194, -0.06100469773325479, 2.152622514404986, 14.7604,
      29.2922,
    ],
  },
  bicristalBreadth: {
    survey: "ANSUR II",
    column: "bicristalbreadth",
    female: [
      165.83328628234585, 0.009338075025786416, 1.3615989618226945, 16.1118,
      31.1484,
    ],
    male: [
      105.88565792205539, 0.06345365448074128, 0.6794525697207474, 12.4101,
      24.5381,
    ],
  },
  bimalleolarBreadth: {
    survey: "ANSUR II",
    column: "bimalleolarbreadth",
    female: [
      27.61717957130878, 0.020114384598491197, 0.09851082243255554, 2.7682,
      5.6787,
    ],
    male: [
      30.41672964423791, 0.020646906453937786, 0.09480128434342723, 3.3418,
      6.5285,
    ],
  },
  ankleCircumference: {
    survey: "ANSUR II",
    column: "anklecircumference",
    female: [
      139.86666885894527, 0.014074166473799585, 0.7815083422128375, 11.7416,
      22.5977,
    ],
    male: [
      153.09128449299016, 0.007911065348470171, 0.7291423002715968, 10.0425,
      19.8373,
    ],
  },
  ballOfFootLength: {
    survey: "ANSUR II",
    column: "balloffootlength",
    female: [
      29.644474594052994, 0.08541121904722314, 0.19653698876753659, 6.7690,
      13.5051,
    ],
    male: [
      34.279708400818166, 0.08807673449483443, 0.14000433917261743, 7.5899,
      14.9410,
    ],
  },
  ballOfFootCircumference: {
    survey: "ANSUR II",
    column: "balloffootcircumference",
    female: [
      118.60186261198206, 0.04832065017757406, 0.45484556277283833, 9.3252,
      18.2167,
    ],
    male: [
      133.54714418182897, 0.04540094459871258, 0.45292808014661995, 9.7761,
      19.1704,
    ],
  },
  heelAnkleCircumference: {
    survey: "ANSUR II",
    column: "heelanklecircumference",
    female: [
      111.01747549013157, 0.09464734540452373, 0.6666808168911805, 9.8452,
      19.6835,
    ],
    male: [
      121.69901943463177, 0.0966360354178195, 0.608726049627393, 10.1014,
      19.8585,
    ],
  },
  midpatellaHeight: {
    survey: "ANSUR II",
    column: "kneeheightmidpatella",
    female: [
      -101.0164272459014, 0.3347312845391609, 0.07327243278556844, 13.9797,
      27.4823,
    ],
    male: [
      -113.03192479399813, 0.3429657345071324, -0.010540445258260015, 15.5434,
      30.5193,
    ],
  },
  crotchLength: {
    survey: "ANSUR II",
    column: "crotchlengthomphalion",
    female: [
      304.6417009728305, 0.11026581340253486, 2.0164899922847597, 32.9360,
      64.8767,
    ],
    male: [
      316.57252343163384, 0.0687873657991932, 2.162736699475745, 32.5588,
      63.4654,
    ],
  },
  posteriorCrotchLength: {
    survey: "ANSUR II",
    column: "crotchlengthposterioromphalion",
    female: [
      106.44768598102188, 0.12390634053743935, 0.4963553852051694, 25.9839,
      50.8531,
    ],
    male: [
      101.43185361505002, 0.12270586531838089, 0.4558694087634421, 26.4226,
      51.6250,
    ],
  },
  chestCircumference: {
    survey: "ANSUR 1988",
    column: "CHEST_CIRC",
    female: [
      916.4798535111063, -0.2822867884436687, 7.2652060816890724, 34.1898,
      68.4053,
    ],
    male: [
      928.0021378337508, -0.24208158142741423, 6.222938986565075, 30.5342,
      59.8005,
    ],
  },
  underbustCircumference: {
    survey: "ANSUR 1988",
    column: "CHEST_CIRC-BELOW_BUST_",
    female: [
      703.0649076843956, -0.1686744283290231, 5.505827590877287, 29.4315,
      57.3808,
    ],
    male: [
      894.5959747535824, -0.24289208195338652, 5.835308831446834, 30.9570,
      61.0591,
    ],
  },
  waistCircumference: {
    survey: "ANSUR 1988",
    column: "WAIST_CIRC_NATURAL",
    female: [
      805.3375523655372, -0.33494472342023457, 7.5132562108407575, 31.0795,
      61.0928,
    ],
    male: [
      895.3110657008767, -0.33594880951784367, 6.809584109087421, 33.0305,
      66.2411,
    ],
  },
  hipCircumference: {
    survey: "ANSUR 1988",
    column: "BUTTOCK_CIRC",
    female: [
      771.6970034220919, -0.14922383333756942, 7.068133442584141, 25.1103,
      49.7728,
    ],
    male: [
      789.6876980355236, -0.14486111673743168, 5.712158849332235, 20.0926,
      40.3559,
    ],
  },
  neckBaseCircumference: {
    survey: "ANSUR 1988",
    column: "NECK_CIRC-BASE",
    female: [
      249.98157001256558, 0.009441873972549773, 1.30296889661288, 11.8704,
      23.2471,
    ],
    male: [
      329.12726891972125, -0.016143464678261957, 1.3707983960040313, 14.1062,
      27.8517,
    ],
  },
  bustPointWidth: {
    survey: "ANSUR 1988",
    column: "BUSTPOINT_TO_BUSTPOINT_BRTH",
    female: [
      145.95760235906207, -0.010733991333255507, 0.9084992346191547, 14.4602,
      28.5449,
    ],
    male: [
      170.74321861596545, -0.026951657306040693, 1.1780150565451997, 14.4100,
      28.7107,
    ],
  },
  backNeckToWaist: {
    survey: "ANSUR 1988",
    column: "WAIST_NAT_LNTH",
    female: [
      56.264330719740244, 0.19450004698887535, -0.09453456705561668, 21.8110,
      43.0734,
    ],
    male: [
      49.06991037891609, 0.20699091365181305, -0.006506524391789311, 18.6720,
      36.2529,
    ],
  },
  sideNeckToBustPoint: {
    survey: "ANSUR 1988",
    column: "NECK_TO_BUSTPOINT_LNTH",
    female: [
      190.98402827082953, -0.015467394106520488, 1.64785226387496, 17.8029,
      34.2308,
    ],
    male: [
      173.10487372611402, 0.005563781698983671, 1.1408495390728683, 12.6690,
      25.9183,
    ],
  },
  axillaryArmCircumference: {
    survey: "ANSUR 1988",
    column: "ARM_CIRC-AXILLARY",
    female: [
      349.2685433915237, -0.1483587926924913, 2.9675522125484637, 11.8247,
      23.1569,
    ],
    male: [
      378.4677077497031, -0.136973206280087, 2.5101399375796167, 12.2203,
      23.9775,
    ],
  },
  elbowCircumference: {
    survey: "ANSUR 1988",
    column: "ELBOW_CIRC-EXTENDED",
    female: [
      172.77897646000562, -0.013548116873712684, 1.4122545119363943, 7.1009,
      13.8781,
    ],
    male: [
      193.2283860611832, -0.005785864095098687, 1.1977301061543655, 7.8841,
      15.4721,
    ],
  },
  handCircumference: {
    survey: "ANSUR 1988",
    column: "HAND_CIRC_AT_METACARPALE",
    female: [
      106.66800668102323, 0.03318572747669029, 0.40974751165660406, 6.8923,
      13.7129,
    ],
    male: [
      128.76156556408023, 0.029139849522481227, 0.43143486275886755, 7.5406,
      15.1523,
    ],
  },
  inseam: {
    survey: "ANSUR 1988",
    column: "CROTCH_HT - LATERAL-MALLEOUS_HT",
    female: [
      -213.83199695751483, 0.5886570357070046, -0.5575177326134588, 24.7899,
      46.7306,
    ],
    male: [
      -259.07152344402994, 0.6191096528310335, -0.7369718762827354, 24.4917,
      46.6982,
    ],
  },
  thighCircumference: {
    survey: "ANSUR 1988",
    column: "THIGH_CIRC-PROXIMAL",
    female: [
      564.4722901224145, -0.20258548229273954, 5.577432186500522, 17.8716,
      34.6866,
    ],
    male: [
      602.3769968392899, -0.21189060641534016, 4.665428267924441, 18.2267,
      36.2751,
    ],
  },
  kneeCircumference: {
    survey: "ANSUR 1988",
    column: "KNEE_CIRC",
    female: [
      251.38350936915523, -0.022114877174843523, 2.415917221568926, 12.6778,
      25.1273,
    ],
    male: [
      261.98776197523716, -0.008031090848862051, 1.7643402701984066, 10.8300,
      21.5430,
    ],
  },
  sideNeckPointHeight: {
    survey: "ANSUR 1988",
    column: "NECK_HT-LATERAL",
    female: [
      -74.07342947338758, 0.8967253223171571, 0.15203283997483533, 8.9992,
      17.3370,
    ],
    male: [
      -61.93758656831218, 0.8817705529736363, 0.296093203593368, 10.1731,
      19.7706,
    ],
  },
  chestBreadth: {
    survey: "ANSUR 1988",
    column: "CHEST_BRTH",
    female: [
      250.93482018226229, -0.05867719085568619, 2.004318645868677, 12.5687,
      24.5973,
    ],
    male: [
      303.271967916514, -0.084580142760804, 2.12423411345866, 14.4723, 28.5643,
    ],
  },
  chestDepth: {
    survey: "ANSUR 1988",
    column: "CHEST_DEPTH",
    female: [
      271.8549677510016, -0.10959621979325458, 2.356467551626207, 12.3735,
      24.5474,
    ],
    male: [
      252.300701166514, -0.08857563619470768, 1.8657528209508785, 11.4389,
      22.6922,
    ],
  },
  waistHeight: {
    survey: "ANSUR 1988",
    column: "WAIST_HT_NATURAL",
    female: [
      -110.46756219437745, 0.697110160108764, 0.50205049021244, 22.0187, 42.9598,
    ],
    male: [
      -100.01972445777601, 0.6797870489567464, 0.4269041232017831, 19.8257,
      38.6170,
    ],
  },
  heelBreadth: {
    survey: "ANSUR 1988",
    column: "HEEL_BRTH",
    female: [
      45.20148338948007, 0.0008322568565678578, 0.2651737687732041, 4.2474,
      8.2490,
    ],
    male: [
      49.1387370734565, 0.0016885033573722655, 0.22987314385570193, 4.5288,
      8.7076,
    ],
  },
  instepLength: {
    survey: "ANSUR 1988",
    column: "INSTEP_LNTH",
    female: [
      29.039084225029367, 0.08364969416300731, 0.22640249959515626, 7.0268,
      14.0647,
    ],
    male: [
      35.3292010200517, 0.08380614142283035, 0.17216413523676444, 7.9209,
      15.4811,
    ],
  },
  glutealFurrowHeight: {
    survey: "ANSUR 1988",
    column: "GLUTEAL_FURROW_HT",
    female: [
      -184.76798884888518, 0.582563576756307, -0.32441261700997, 24.0366,
      46.2523,
    ],
    male: [
      -228.74284824562653, 0.6080044773483279, -0.3104116854472704, 24.0470,
      46.6164,
    ],
  },
  calfHeight: {
    survey: "ANSUR 1988",
    column: "CALF_HT",
    female: [
      -89.07914218234278, 0.24203824270745325, 0.1747833650104011, 17.6452,
      34.8124,
    ],
    male: [
      -109.86383374397205, 0.26462296995435175, -0.01749537920559265, 15.9118,
      32.0496,
    ],
  },
  thumbBreadth: {
    survey: "ANSUR 1988",
    column: "THUMB_BRTH",
    female: [
      14.622536061950578, 0.0019667263783160944, 0.04559913468492553, 1.1639,
      2.2889,
    ],
    male: [
      17.355366818022738, 0.001848994884285885, 0.0451560121999642, 1.2373,
      2.3303,
    ],
  },
};

// The supported image of each affine model is certified once in the tests.
// Neither external documents nor runtime edits can replace its coefficients.
for (const model of Object.values(HUMAN_SURVEY_MODELS)) {
  Object.freeze(model.female);
  Object.freeze(model.male);
  Object.freeze(model);
}
Object.freeze(HUMAN_SURVEY_MODELS);
