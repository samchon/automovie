# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IShare

## @evidence contracts/development/common.md#meaningful-documentation

The props name the kind's entry, every role with its performer and hand, the prop, a given contact second and a given hold, each with its unit and what its absence means.

## @evidence contracts/development/design.md#principled-representation

A kind is named, not built: its roles, contacts and timing are the table's data, so a law states only what the entry leaves open and computes nothing of the contact.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields; the hold is the only timing a law may give, because the approach is read from each role's skill.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IShared

## @evidence contracts/development/common.md#meaningful-documentation

The record names the meeting, each role's world contact frame with its +Y on that role's outward normal, and the contact's second since the action's start.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.Kind

## @evidence contracts/development/design.md#principled-representation

A closed union of the table's entries, so a law cannot name a kind the table lacks.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Seven entries, each written; another contact made together is an additive entry with its sources.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKind

## @evidence contracts/development/common.md#meaningful-documentation

An entry names its two roles, each role's contact, the approach width and dwell, and its sources, and states the place rule Meeting evaluates for every entry.

## @evidence contracts/development/design.md#principled-representation

An entry is a declaration: the place rule and the timing law are Meeting's, entry-independent, so the only per-kind facts are the contacts, bands, facings and the cited dwell.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Roles, timing and a source; nothing a law could compute from them is stored.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindRole

## @evidence contracts/development/common.md#meaningful-documentation

A role is a name unique within its kind and the contact it makes.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindContact

## @evidence contracts/development/design.md#principled-representation

A tagged union of the two ways a body makes a shared contact: a hand surface brought to a band, or a site of the body brought by a bow.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two variants; a foot or a held prop's point would be additive variants.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindHand

## @evidence contracts/development/common.md#meaningful-documentation

The contacting surface, the hand's shape, the height band on the role's own body and the facing of the surface's outward normal.

## @evidence contracts/development/design.md#principled-representation

Bands are body-relative names, so one entry fits a tall and a small performer, and the contact height is their mean.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindSite

## @evidence contracts/development/common.md#meaningful-documentation

The region of the role's own body that makes the contact, brought there by turning the trunk about the hips.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.KindFacing

## @evidence contracts/development/design.md#principled-representation

Four facings name every contact of the table: along the floor toward the partner, up, down, and across toward the midline for a palm turned to the side opposite the acting hand.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindTiming

## @evidence contracts/development/common.md#meaningful-documentation

The approach's goal width in metres, read as an aimed movement at each role's skill, and the dwell after the contact.

## @evidence contracts/development/design.md#principled-representation

The approach is Fitts's law over each role's own distance, so only the width is per kind; the dwell is a cited range across skill.

# src/motion/IAutoMovieMotionHumanMeeting.ts#IAutoMovieMotionHumanMeeting.IKindDwell

## @evidence contracts/development/common.md#meaningful-documentation

Whether the contact is held or rebounds, and its seconds across skill, the longest role's reading being the meeting's.
