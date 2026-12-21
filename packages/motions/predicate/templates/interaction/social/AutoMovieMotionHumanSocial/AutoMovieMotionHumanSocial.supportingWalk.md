# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.supportingWalk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The helper follows the walker while holding the assigned wrist and back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls walk(props, role) for "helper" or "second" to emit a "follow" meetingLink anchored to props.helped.action gripping the helped actor's wrist and bearing the opposite palm on their back. Computes no follower footwork, torso lean or grip IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.supportingWalk requests this outcome. AutoMovieMotionHumanSocial.test.ts covers group program admission, paired rims, wrist assignment and arm counts. Each displayed outcome still requires playback verification.
