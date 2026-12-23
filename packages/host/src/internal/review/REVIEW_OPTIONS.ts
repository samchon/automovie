import type { IHostOption } from "../command/IHostOption";

/** The options `automovie review` takes. */
export const REVIEW_OPTIONS: readonly IHostOption[] = [
  {
    name: "url",
    value: "<address>",
    text: "Address of the running inspector page to record.",
  },
  {
    name: "seconds",
    value: "<s>",
    text: "With --url, the wall-clock seconds of playback to record.",
  },
  {
    name: "file",
    value: "<video>",
    text: "Rendered film a new or rebound mark observes, beside its render-report.json. With --mark alone, where that same film now lies.",
  },
  {
    name: "mark",
    value: "<review.json>",
    text: "Mark to reopen over its exact source bytes, or to rebind with --file and a new time.",
  },
  {
    name: "at",
    value: "<s>",
    text: "The film second a mark observes. Excludes --from and --to.",
  },
  {
    name: "from",
    value: "<s>",
    text: "With --to, the first film second of the observed span.",
  },
  {
    name: "to",
    value: "<s>",
    text: "With --from, the end of that span, above its start.",
  },
  {
    name: "note",
    value: "<text>",
    text: "What the mark records. A rebound mark keeps its note when omitted.",
  },
  {
    name: "reviewer",
    value: "<name>",
    text: "Who decided, with --decision and --viewed.",
  },
  {
    name: "decision",
    value: "accepted|needs-repair",
    text: "The decision, with --reviewer and --viewed.",
  },
  {
    name: "viewed",
    value: "still|playback|listening",
    text: "How the reviewer judged it: a still at --at, or playback or listening over --from and --to.",
  },
  {
    name: "pick",
    value: "<u>:<v>,...",
    text: "With --file and --at, points as fractions of the picture from its top-left corner. The mark records what lies under them, drawn from the production as it builds now.",
  },
  {
    name: "module",
    value: "<file>",
    text: "Module a pick is drawn from. A rebound mark keeps its module when omitted.",
  },
  {
    name: "props",
    value: "<json>",
    text: "With --module, the JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "out",
    value: "<dir>",
    text: "Folder to write. Omit it to use the review folder, which the command prints.",
  },
];
