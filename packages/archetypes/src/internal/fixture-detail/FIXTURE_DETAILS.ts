import { APPARATUS_DRESSES as BUILT } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES as ROUND } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { framed } from "../detail-forms/framed";
import { pane } from "../detail-forms/pane";
import { turnedForm } from "../detail-forms/turnedForm";
import { FIXTURE_DRESSES as FITTED } from "./FIXTURE_DRESSES";

/** A recessed joint and a bevel on a support whose diameter includes the end fitting. */
const fittedEnd = turnedForm([
  [0.88, 0], [1, 0, 0.12], [1, 0, 0.3], [0.9, 0, 0.34], [1, 0, 0.38],
  [1, 1, -0.38], [0.9, 1, -0.34], [1, 1, -0.3], [1, 1, -0.12], [0.88, 1],
]);

/** The mixer of a basin or a sink. */
const MIXER: readonly IDetailForm.Row[] = [
  [/^(tap-)?body$/, FITTED.mixer],
  [/^(tap-)?spout$/, FITTED.spout],
  [/^(tap-)?lever$/, FITTED.housing],
];

/** Round rails on posts beside steps, a slope or a passage. */
const RAILED: readonly IDetailForm.Row[] = [
  [/^post-/, FITTED.flangedPost],
  [/rail/i, JOINERY.pull],
];

/** What high detail shows of the fittings, appliances, openings and street furniture of a building. */
export const FIXTURE_DETAILS = {
  accessHardware: [
    [/^(bow|blade|card)$/, FITTED.plate],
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
    [/^cardReader$/, FITTED.housing, "any"],
    [/^(key\d|enterKey)Cap$/, FITTED.keyFront, "any"],
    [/^collar$/, ROUND.easedRing],
    [/^buttonCap$/, ROUND.bar],
  ],
  appliance: [
    [/^(door-leaf|oven-door)$/, FITTED.glazed],
    [/^(fridge|freezer)Door-leaf$/, FITTED.housing],
    [/^(handle|oven-handle|door-handle|.*Grip-bar)$/, JOINERY.pull],
    [/^(handle-post|oven-handle-mount)-/, JOINERY.rose],
    [/Grip-mount-/, FITTED.roseOnFace],
    [/^(key|key\{column\.number\}-cap)$/, FITTED.keyFront],
    [/^(knob-\d+|dial)$/, FITTED.dial],
    [/^rack$/, FITTED.rack],
    [/^shelf$/, JOINERY.board],
    [/^door-ring$/, FITTED.porthole],
    [/^lip$/, FITTED.front],
    [
      /^(bottom|roof|side.*|back|panel|base|hob|fascia|plinth|divider|body-back)$/,
      FITTED.sheet,
    ],
  ],
  bar: [
    [/^bar$/, JOINERY.pull],
    [/^support-/, fittedEnd],
  ],
  barrel: [
    [/^steelDrum$/, FITTED.steelDrum],
    [/^keg$/, FITTED.keg],
  ],
  board: [
    [/^board$/, FITTED.bordered],
    [/^tray$/, FITTED.penLedge],
  ],
  bollard: [[/^shaft$/, BUILT.cappedPost]],
  cellFront: [
    [/^bar$/, ROUND.bar],
    [/^flat$/, JOINERY.board],
  ],
  control: [
    [/^(hub|arm)$/, ROUND.bar],
    [/^head$/, FITTED.dial],
    [/^bar$/, FITTED.housing],
  ],
  conveyance: [
    [/^call-key$/, FITTED.keyFront],
    [/^call-station$/, FITTED.plate],
    [/Rail$|-rail-?/, JOINERY.pull],
    [
      /Door-leaf$|^(floor|roof|back|side-|header|return-|landing-|.*Landing|base)/,
      FITTED.sheet,
    ],
  ],
  counter: [
    [/^(plinth|body|ledge)$/, FITTED.sheet],
    [/^top$/, FITTED.moulded],
    [/^scanner-bed$/, pane("y")],
    [/^window$/, pane("z")],
    [/^trigger$/, FITTED.plate],
    [/^foot$/, ROUND.bar],
  ],
  covering: [
    [/^(rod|wand)$/, JOINERY.pull],
    [/-bracket$/, FITTED.roseOnFace],
    [/^(head-rail|bottom-bar)$/, FITTED.sheet],
  ],
  fireHydrant: [
    [/^barrel$/, FITTED.hydrant],
    [/^nut$/, FITTED.pentagon],
    [/^(pumper|hose-)/, FITTED.outlet],
  ],
  gate: [
    [/^(cabinet|lid|reader|bearing)/, FITTED.housing],
    [/^plinth-/, FITTED.sheet],
    [/^hub$/, ROUND.bar],
    [/^arm/, JOINERY.pull],
    [/^post-/, BUILT.cappedPost],
    [/^(wing|leaf)-/, JOINERY.board],
  ],
  handhold: [
    [/^pole$/, fittedEnd],
    [/^(rail|grip)$/, JOINERY.pull],
    [/^clamp$/, ROUND.easedRing],
  ],
  hatch: [
    [/^curb-/, FITTED.sheet],
    [/^cover$/, framed("y", { wide: 1.5 })],
  ],
  kerb: [[/./, FITTED.concrete]],
  ladder: [
    [/^rail-/, JOINERY.tubeLeg],
    [/^rung$/, FITTED.ribbedBar],
  ],
  lampPost: [
    [/^base$/, FITTED.columnBase],
    [/^luminaire$/, FITTED.lantern],
  ],
  load: [
    [/^(crate|side-)/, JOINERY.board],
    [/^end/, FITTED.plate],
  ],
  mirror: [
    [/^frame$/, FITTED.moulding],
    [/^glass$/, BUILT.sheetZ],
    [/^panel$/, FITTED.bordered],
    [/^(foot|post)-|^rail$/, JOINERY.board],
    [/^pin-/, ROUND.bar],
  ],
  overheadBin: [
    [/^latch$/, FITTED.housing],
    [/^(end|cheek)-/, FITTED.plate],
  ],
  ramp: [[/^landing$/, FITTED.concrete], ...RAILED],
  rack: [
    [/^post-/, BUILT.beadedBar],
    [/^foot-/, ROUND.bar],
    [/rail$/, JOINERY.pull],
  ],
  saloonDoor: [[/^leaf-/, framed("z", { wide: 2 }, true, [1, 2])]],
  sanitary: [
    [/^floor$/, JOINERY.board],
    [/^(back|apron)$/, FITTED.rimX],
    [/^end-/, FITTED.rimZ],
    [/^bowl$/, FITTED.bowl],
    [/^ring$/, ROUND.felt],
    [/^rear$/, FITTED.moulded],
    [/^tank$/, FITTED.cistern],
    [/^flush-stem$/, JOINERY.rose],
    [/^flush-lever$/, JOINERY.pull],
    ...MIXER,
  ],
  beerTap: [
    [/^base$/, FITTED.disc],
    [/^column$/, FITTED.flangedPost],
    [/^head$/, BUILT.beadedBar],
    [/-body$/, FITTED.mixer],
    [/-spout$/, ROUND.bar],
    [/-stud$/, JOINERY.pull],
  ],
  serviceCabinet: [
    [/^(cabinet-front|head-front)$/, FITTED.front],
    [/-bezel$/, FITTED.front],
    [
      /^(cabinet|shelf|head|spacer|side-.*|floor|roof|back|partition|flap)$/,
      FITTED.sheet,
    ],
    [/^(screen|display|window)$/, pane("z")],
    [/^key(Plus|Minus|Cancel|Ok)-cap$/, FITTED.disc],
    [/^(key|(key\w*|key\{column\.number\}|cancel|clear|enter|blank)-cap)$/, FITTED.keyFront],
    [/^keypad$/, FITTED.sheet],
  ],
  shower: [
    [/^wall-/, FITTED.sheet],
    [/^(tray|seat)$/, FITTED.moulded],
    [/^valve$/, ROUND.knurled],
    [/^arm$/, JOINERY.rose],
    [/^head$/, FITTED.rainHead],
    [/^drain$/, FITTED.drain],
  ],
  signPost: [
    [/^post$/, BUILT.tubeY],
    [/^sign$/, FITTED.plate],
  ],
  stairs: [[/^(step|landing)$/, FITTED.moulded], ...RAILED],
  rocker: [
    [/^plate$/, FITTED.plate],
    [/^face$/, FITTED.housing],
  ],
  callButton: [
    [/^plate$/, FITTED.plate],
    [/^face$/, FITTED.disc],
  ],
  window: [
    [/^wall/, FITTED.sheet],
    [/^(jamb-|head|sash-|fixed-)/, JOINERY.board],
    [/^handle$/, JOINERY.pull],
    [/^handle-mount-/, JOINERY.rose],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
