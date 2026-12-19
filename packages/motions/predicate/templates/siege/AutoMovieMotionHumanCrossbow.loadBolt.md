# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes placing the held bolt onto the crossbow nock and releasing it through the handling template's put-down; the compiler solves the bolt placement.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Packs authored bolt, hand and crossbow fields into a literal socket putDown request naming nock point and via, without computing bolt geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.loadBolt: Composes placing the held bolt onto the crossbow nock and releasing it through the handling template's put-down; the compiler solves the bolt placement. It promises the held bolt's nock laid on the crossbow's and let go. The feature case `crossbow-load-bolt` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` holds an arrow by its `nockGrip` in the right hand beside the stock bow, and requires the bolt's `nock` within the site tolerance of the crossbow's `nock` at the film end and the right hand no longer gripping the bolt there.
