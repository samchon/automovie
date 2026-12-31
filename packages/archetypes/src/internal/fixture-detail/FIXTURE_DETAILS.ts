import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { turnedForm } from "../detail-forms/turnedForm";
import { FIXTURE_DRESSES } from "./FIXTURE_DRESSES";

/** A recessed joint and a bevel on a support whose diameter includes the end fitting. */
const fittedEnd = turnedForm([
  [0.88, 0], [1, 0, 0.12], [1, 0, 0.3], [0.9, 0, 0.34], [1, 0, 0.38],
  [1, 1, -0.38], [0.9, 1, -0.34], [1, 1, -0.3], [1, 1, -0.12], [0.88, 1],
]);

/** The mixer of a basin or a sink. */
const MIXER: readonly IDetailForm.Row[] = [
  [/^(tap-)?body$/, FIXTURE_DRESSES.mixer],
  [/^(tap-)?spout$/, FIXTURE_DRESSES.spout],
  [/^(tap-)?lever$/, FIXTURE_DRESSES.housing],
];

/** Round rails on posts beside steps, a slope or a passage. */
const RAILED: readonly IDetailForm.Row[] = [
  [/^post-/, FIXTURE_DRESSES.flangedPost],
  [/rail/i, JOINERY_DRESSES.pull],
];

/** What high detail shows of the fittings, appliances, openings and street furniture of a building. */
export const FIXTURE_DETAILS = {
  accessHardware: [
    [/^(bow|blade|card)$/, FIXTURE_DRESSES.plate],
    [
      /^plate$/,
      edgedForm("z", "z", 0.3, [
        [0, 0],
        [0.7, 0],
        [0.9, 0.05],
        [1, 0.18],
      ]),
      "any",
    ],
    [/^cardReader$/, FIXTURE_DRESSES.housing, "any"],
    [/^(key\d|enterKey)Cap$/, FIXTURE_DRESSES.keyFront, "any"],
    [/^collar$/, ROUND_DRESSES.easedRing],
    [/^buttonCap$/, ROUND_DRESSES.bar],
  ],
  appliance: [
    [/^(door-leaf|oven-door)$/, FIXTURE_DRESSES.glazed],
    [/^(fridge|freezer)Door-leaf$/, FIXTURE_DRESSES.housing],
    [/^(handle|oven-handle|door-handle|.*Grip-bar)$/, JOINERY_DRESSES.pull],
    [/^(handle-post|oven-handle-mount)-/, JOINERY_DRESSES.rose],
    [/Grip-mount-/, FIXTURE_DRESSES.roseOnFace],
    [/^(key|key\{column\.number\}-cap)$/, FIXTURE_DRESSES.keyFront],
    [/^(knob-\d+|dial)$/, FIXTURE_DRESSES.dial],
    [/^rack$/, FIXTURE_DRESSES.rack],
    [/^shelf$/, JOINERY_DRESSES.board],
    [/^door-ring$/, FIXTURE_DRESSES.porthole],
    [/^lip$/, FIXTURE_DRESSES.front],
    [
      /^(bottom|roof|side.*|back|panel|base|hob|fascia|plinth|divider|body-back)$/,
      FIXTURE_DRESSES.sheet,
    ],
  ],
  bar: [
    [/^bar$/, JOINERY_DRESSES.pull],
    [/^support-/, fittedEnd],
  ],
  barrel: [
    [/^steelDrum$/, FIXTURE_DRESSES.steelDrum],
    [/^keg$/, FIXTURE_DRESSES.keg],
  ],
  board: [
    [/^board$/, FIXTURE_DRESSES.bordered],
    [/^tray$/, FIXTURE_DRESSES.penLedge],
  ],
  bollard: [[/^shaft$/, APPARATUS_DRESSES.cappedPost]],
  cellFront: [
    [/^bar$/, ROUND_DRESSES.bar],
    [/^flat$/, JOINERY_DRESSES.board],
  ],
  control: [
    [/^(hub|arm)$/, ROUND_DRESSES.bar],
    [/^head$/, FIXTURE_DRESSES.dial],
    [/^bar$/, FIXTURE_DRESSES.housing],
  ],
  conveyance: [
    [/^call-key$/, FIXTURE_DRESSES.keyFront],
    [/^call-station$/, FIXTURE_DRESSES.plate],
    [/Rail$|-rail-?/, JOINERY_DRESSES.pull],
    [
      /Door-leaf$|^(floor|roof|back|side-|header|return-|landing-|.*Landing|base)/,
      FIXTURE_DRESSES.sheet,
    ],
  ],
  counter: [
    [/^(plinth|body|ledge)$/, FIXTURE_DRESSES.sheet],
    [/^top$/, FIXTURE_DRESSES.moulded],
    [/^scanner-bed$/, pane("y")],
    [/^window$/, pane("z")],
    [/^trigger$/, FIXTURE_DRESSES.plate],
    [/^foot$/, ROUND_DRESSES.bar],
  ],
  covering: [
    [/^(rod|wand)$/, JOINERY_DRESSES.pull],
    [/-bracket$/, FIXTURE_DRESSES.roseOnFace],
    [/^(head-rail|bottom-bar)$/, FIXTURE_DRESSES.sheet],
  ],
  fireHydrant: [
    [/^barrel$/, FIXTURE_DRESSES.hydrant],
    [/^nut$/, FIXTURE_DRESSES.pentagon],
    [/^(pumper|hose-)/, FIXTURE_DRESSES.outlet],
  ],
  gate: [
    [/^(cabinet|lid|reader|bearing)/, FIXTURE_DRESSES.housing],
    [/^plinth-/, FIXTURE_DRESSES.sheet],
    [/^hub$/, ROUND_DRESSES.bar],
    [/^arm/, JOINERY_DRESSES.pull],
    [/^post-/, APPARATUS_DRESSES.cappedPost],
    [/^(wing|leaf)-/, JOINERY_DRESSES.board],
  ],
  handhold: [
    [/^pole$/, fittedEnd],
    [/^(rail|grip)$/, JOINERY_DRESSES.pull],
    [/^clamp$/, ROUND_DRESSES.easedRing],
  ],
  hatch: [
    [/^curb-/, FIXTURE_DRESSES.sheet],
    [/^cover$/, framed("y", { wide: 1.5 })],
  ],
  kerb: [[/./, FIXTURE_DRESSES.concrete]],
  ladder: [
    [/^rail-/, JOINERY_DRESSES.tubeLeg],
    [/^rung$/, FIXTURE_DRESSES.ribbedBar],
  ],
  lampPost: [
    [/^base$/, FIXTURE_DRESSES.columnBase],
    [/^luminaire$/, FIXTURE_DRESSES.lantern],
  ],
  load: [
    [/^(crate|side-)/, JOINERY_DRESSES.board],
    [/^end/, FIXTURE_DRESSES.plate],
  ],
  mirror: [
    [/^frame$/, FIXTURE_DRESSES.moulding],
    [/^glass$/, APPARATUS_DRESSES.sheetZ],
    [/^panel$/, FIXTURE_DRESSES.bordered],
    [/^(foot|post)-|^rail$/, JOINERY_DRESSES.board],
    [/^pin-/, ROUND_DRESSES.bar],
  ],
  overheadBin: [
    [/^latch$/, FIXTURE_DRESSES.housing],
    [/^(end|cheek)-/, FIXTURE_DRESSES.plate],
  ],
  ramp: [[/^landing$/, FIXTURE_DRESSES.concrete], ...RAILED],
  rack: [
    [/^post-/, APPARATUS_DRESSES.beadedBar],
    [/^foot-/, ROUND_DRESSES.bar],
    [/rail$/, JOINERY_DRESSES.pull],
  ],
  saloonDoor: [[/^leaf-/, framed("z", { wide: 2 }, true, [1, 2])]],
  sanitary: [
    [/^floor$/, JOINERY_DRESSES.board],
    [/^(back|apron)$/, FIXTURE_DRESSES.rimX],
    [/^end-/, FIXTURE_DRESSES.rimZ],
    [/^bowl$/, FIXTURE_DRESSES.bowl],
    [/^ring$/, ROUND_DRESSES.felt],
    [/^rear$/, FIXTURE_DRESSES.moulded],
    [/^tank$/, FIXTURE_DRESSES.cistern],
    [/^flush-stem$/, JOINERY_DRESSES.rose],
    [/^flush-lever$/, JOINERY_DRESSES.pull],
    ...MIXER,
  ],
  beerTap: [
    [/^base$/, FIXTURE_DRESSES.disc],
    [/^column$/, FIXTURE_DRESSES.flangedPost],
    [/^head$/, APPARATUS_DRESSES.beadedBar],
    [/-body$/, FIXTURE_DRESSES.mixer],
    [/-spout$/, ROUND_DRESSES.bar],
    [/-stud$/, JOINERY_DRESSES.pull],
  ],
  serviceCabinet: [
    [/^(cabinet-front|head-front)$/, FIXTURE_DRESSES.front],
    [/-bezel$/, FIXTURE_DRESSES.front],
    [
      /^(cabinet|shelf|head|spacer|side-.*|floor|roof|back|partition|flap)$/,
      FIXTURE_DRESSES.sheet,
    ],
    [/^(screen|display|window)$/, pane("z")],
    [/^key(Plus|Minus|Cancel|Ok)-cap$/, FIXTURE_DRESSES.disc],
    [/^(key|(key\w*|key\{column\.number\}|cancel|clear|enter|blank)-cap)$/, FIXTURE_DRESSES.keyFront],
    [/^keypad$/, FIXTURE_DRESSES.sheet],
  ],
  shower: [
    [/^wall-/, FIXTURE_DRESSES.sheet],
    [/^(tray|seat)$/, FIXTURE_DRESSES.moulded],
    [/^valve$/, ROUND_DRESSES.knurled],
    [/^arm$/, JOINERY_DRESSES.rose],
    [/^head$/, FIXTURE_DRESSES.rainHead],
    [/^drain$/, FIXTURE_DRESSES.drain],
  ],
  signPost: [
    [/^post$/, APPARATUS_DRESSES.tubeY],
    [/^sign$/, FIXTURE_DRESSES.plate],
  ],
  stairs: [[/^(step|landing)$/, FIXTURE_DRESSES.moulded], ...RAILED],
  rocker: [
    [/^plate$/, FIXTURE_DRESSES.plate],
    [/^face$/, FIXTURE_DRESSES.housing],
  ],
  callButton: [
    [/^plate$/, FIXTURE_DRESSES.plate],
    [/^face$/, FIXTURE_DRESSES.disc],
  ],
  window: [
    [/^wall/, FIXTURE_DRESSES.sheet],
    [/^(jamb-|head|sash-|fixed-)/, JOINERY_DRESSES.board],
    [/^handle$/, JOINERY_DRESSES.pull],
    [/^handle-mount-/, JOINERY_DRESSES.rose],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
